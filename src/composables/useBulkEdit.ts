import { computed, ref, shallowReactive, toRaw, watch } from "vue";
import { useTableSession } from "@/composables/useCheckedRows";
import { confirmDelete } from "@/services/confirm";
import type { TableColumn } from "@/types/table";
import type { RowCard } from "@/components/base/AppTable.vue";
import { runBulk } from "@/utils/bulk";
import { tr } from "@/i18n";

/* eslint-disable @typescript-eslint/no-explicit-any -- ячейки читаются и пишутся по имени колонки */
type Row = { id: string } & Record<string, any>;
// Стор таблицы с правкой в ячейках (склад, материалы, приход)
interface EditableStore {
  rows: Row[];
  columns: TableColumn[];
  saveRow: (id: string, changes: Record<string, any>) => Promise<object>;
  removeRow: (id: string) => Promise<void>;
}

const READONLY = ["accountNumber", "createdAt", "delete"];
const REQUIRED = ["name", "length", "width", "thickness", "quantity"]; // как в окне «Добавить»
const isEmpty = (v: unknown) => String(v ?? "").trim() === "";
const plain = (v: unknown) => String(v ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const same = (a: unknown, b: unknown) => String(a ?? "") === String(b ?? "");

// Ошибка нового значения или null. Пределы те же, что на сервере.
export function fieldError(name: string, value: unknown) {
  if (isEmpty(value)) return REQUIRED.includes(name) ? tr("Обязательное поле") : null;
  if (name === "name") return null;
  if (!/^\d+(\.\d+)?$/.test(String(value).trim())) return tr("Нужно число, не меньше нуля");
  return name === "earnings" && Number(value) > 1000 ? tr("Не больше {0}", [1000]) : null;
}
// На сервер число уходит числом, пустое — null
const toSend = (name: string, value: unknown) => (isEmpty(value) ? null : name === "name" ? value : Number(value));

// Правка строк в таблице и в блоке отмеченных: проверка, «сохранить все» и «отменить».
// До сохранения правки только в этой вкладке (переживают перезагрузку); на сервер уходят лишь изменённые поля — чужой остаток не перезапишется.
// searchBy — поля поиска: каждое слово должно найтись хотя бы в одном.
export function useBulkEdit(store: EditableStore, table: string, searchBy = ["name"]) {
  const selected = useTableSession<string[]>(`checked:${table}`, []);
  const opened = useTableSession<string[]>(`opened:${table}`, []); // раскрытые карточки в блоке справа
  const drafts = useTableSession<Record<string, Record<string, any>>>(`edits:${table}`, {});
  const busy = ref(false);
  // Строка до правок. Ключ — сам объект: после перезапроса списка строки новые
  const originals = shallowReactive(new Map<Row, Row>());

  const fields = computed(() => store.columns.filter((c) => !READONLY.includes(c.name)));
  const selectedRows = computed(() => store.rows.filter((r) => selected.value.includes(r.id)));

  // Вызывается до первой правки строки (фокус в поле)
  const track = (row: Row) => {
    if (!originals.has(toRaw(row))) originals.set(toRaw(row), { ...toRaw(row) });
  };
  const originalOf = (row: Row) => originals.get(toRaw(row)) ?? row; // строку не трогали — сравниваем с ней самой

  // Поиск по загруженным строкам: отметки, правки и блок справа от него не зависят.
  // По значениям до правки — строка не пропадает из-под рук, пока её меняют.
  const search = ref("");
  const found = computed(() => {
    const words = plain(search.value).split(/\s+/).filter(Boolean);
    return store.rows.filter((r) => words.every((w) => searchBy.some((name) => plain(originalOf(r)[name]).includes(w))));
  });

  const isChanged = (row: Row, name: string) => !same(row[name], originalOf(row)[name]);
  const isDirty = (row: Row) => fields.value.some((f) => isChanged(row, f.name));
  // Изменённые поля строки, как введены
  const editsOf = (row: Row): Record<string, any> =>
    Object.fromEntries(fields.value.filter((f) => isChanged(row, f.name)).map((f) => [f.name, row[f.name]]));

  // Подпись под полем: null — не меняли, ok — новое верное значение, иначе ошибка
  const stateOf = (row: Row, name: string) => {
    if (!isChanged(row, name)) return null;
    const error = fieldError(name, row[name]);
    const was = originalOf(row)[name];
    return error ? { ok: false, text: error } : { ok: true, text: tr("Было: {0}", [isEmpty(was) ? tr("пусто") : was]) };
  };
  const hasErrors = (row: Row) => fields.value.some((f) => stateOf(row, f.name)?.ok === false);
  const dirty = computed(() => store.rows.filter(isDirty));
  const savable = computed(() => dirty.value.filter((r) => !hasErrors(r)));

  // Список загрузили заново — возвращаем несохранённые правки. sync: раньше, чем их сотрёт наблюдатель ниже
  watch(
    () => store.rows,
    (rows) => {
      for (const row of rows.filter((r) => drafts.value[r.id])) {
        track(row);
        Object.assign(row, drafts.value[row.id]);
      }
    },
    { flush: "sync" }
  );
  watch(
    () => store.rows.map((r) => [r.id, editsOf(r)] as const),
    (rows) => {
      drafts.value = Object.fromEntries(rows.filter(([, edits]) => Object.keys(edits).length));
    }
  );
  // Сняли отметку и поставили снова — карточка опять закрыта
  watch(selected, (ids) => (opened.value = opened.value.filter((id) => ids.includes(id))));

  async function saveRow(row: Row) {
    const sent = { ...toRaw(row) };
    const changes = Object.fromEntries(Object.entries(editsOf(row)).map(([name, value]) => [name, toSend(name, value)]));
    const saved = (await store.saveRow(row.id, changes)) as Row;
    // Сервер мог изменить и другие поля (брак меняет остаток). Введённое за время запроса не трогаем.
    for (const key of Object.keys(saved)) if (same(row[key], sent[key])) row[key] = saved[key];
    originals.set(toRaw(row), { ...sent, ...saved });
  }
  // Возвращает строки, с которыми не получилось
  async function run(rows: Row[], action: (row: Row) => Promise<void>, done?: string) {
    busy.value = true;
    const failed = await runBulk(rows, action, done);
    busy.value = false;
    return failed;
  }
  const save = (rows: Row[]) => run(rows, saveRow, tr("Успешно изменено!"));
  // Отмеченными остаются строки, которые не сохранились: с ошибкой в поле или отказом сервера
  // rows — только эти строки (окно одной позиции на телефоне), иначе все правки
  const saveAll = async (rows = dirty.value) => {
    const invalid = rows.filter(hasErrors);
    selected.value = [...invalid, ...(await save(rows.filter((r) => !hasErrors(r))))].map((r) => r.id);
  };
  const cancel = (rows = dirty.value) => rows.forEach((row) => Object.assign(row, originalOf(row)));
  const removeSelected = () => {
    const rows = selectedRows.value;
    confirmDelete(tr("Удалить отмеченные строки: {0}?", [rows.length]), async () => {
      selected.value = (await run(rows, (r) => store.removeRow(r.id))).map((r) => r.id);
    });
  };

  // Строка списка на телефоне
  const card = (row: Record<string, any>): RowCard => ({
    title: row.name || tr("без названия"),
    text: [
      [row.length, row.width, row.thickness].filter(Boolean).join("×"),
      hasErrors(row as Row) ? tr("Есть ошибки") : isDirty(row as Row) ? tr("Изменено") : "",
    ].filter(Boolean).join(" · "),
    note: `${row.quantity ?? 0} ${tr("шт")}`,
  });

  return { card, search, found, selected, selectedRows, opened, busy, fields, dirty, savable, isDirty, hasErrors, stateOf, track, save, saveAll, cancel, removeSelected };
}
export type BulkEdit = ReturnType<typeof useBulkEdit>;
