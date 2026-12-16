import { computed, ref, shallowReactive, toRaw, watch } from "vue";
import { useTableSession } from "@/composables/useCheckedRows";
import { confirmDelete } from "@/services/confirm";
import type { TableColumn } from "@/types/table";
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
// До сохранения правки только в этой вкладке (переживают перезагрузку и поиск); на сервер уходят лишь изменённые поля — чужой остаток не перезапишется.
export function useBulkEdit(store: EditableStore, table: string) {
  const selected = useTableSession<string[]>(`checked:${table}`, []);
  const drafts = useTableSession<Record<string, Record<string, any>>>(`edits:${table}`, {});
  const busy = ref(false);
  // Строка до правок. Ключ — сам объект: после перезапроса списка строки новые и правок у них нет
  const originals = shallowReactive(new Map<Row, Row>());

  const fields = computed(() => store.columns.filter((c) => !READONLY.includes(c.name)));
  const selectedRows = computed(() => store.rows.filter((r) => selected.value.includes(r.id)));

  // Вызывается до первой правки строки (фокус в поле)
  const track = (row: Row) => {
    if (!originals.has(toRaw(row))) originals.set(toRaw(row), { ...toRaw(row) });
  };
  // Изменённые поля строки, как введены
  const editsOf = (row: Row) => {
    const original = originals.get(toRaw(row));
    if (!original) return {};
    return Object.fromEntries(fields.value.filter((f) => !same(row[f.name], original[f.name])).map((f) => [f.name, row[f.name]]));
  };
  const changesOf = (row: Row) => Object.fromEntries(Object.entries(editsOf(row)).map(([name, value]) => [name, toSend(name, value)]));
  const isDirty = (row: Row) => Object.keys(editsOf(row)).length > 0;

  // Список загрузили заново — возвращаем несохранённые правки. sync: раньше, чем их перезапишет наблюдатель ниже
  watch(
    () => store.rows,
    (rows) => {
      for (const row of rows) {
        if (!drafts.value[row.id] || originals.has(toRaw(row))) continue;
        track(row);
        Object.assign(row, drafts.value[row.id]);
      }
    },
    { flush: "sync" }
  );
  watch(
    () => store.rows.filter((r) => originals.has(toRaw(r))).map((r) => [r.id, editsOf(r)] as const),
    (edits) => {
      const next = { ...drafts.value };
      for (const [id, fields] of edits) {
        if (Object.keys(fields).length) next[id] = fields;
        else delete next[id];
      }
      drafts.value = next;
    }
  );

  // Подпись под полем: null — не меняли, ok — новое верное значение, иначе ошибка
  const stateOf = (row: Row, name: string) => {
    const original = originals.get(toRaw(row));
    if (!original || same(row[name], original[name])) return null;
    const error = fieldError(name, row[name]);
    return error ? { ok: false, text: error } : { ok: true, text: tr("Было: {0}", [isEmpty(original[name]) ? tr("пусто") : original[name]]) };
  };
  const hasErrors = (row: Row) => fields.value.some((f) => stateOf(row, f.name)?.ok === false);
  const dirty = computed(() => store.rows.filter(isDirty));
  const savable = computed(() => dirty.value.filter((r) => !hasErrors(r)));

  async function saveRow(row: Row) {
    const changes = changesOf(row);
    const sent = { ...toRaw(row) };
    const saved = (await store.saveRow(row.id, changes)) as Row;
    // Сервер мог изменить и другие поля (брак меняет остаток). Введённое за время запроса не трогаем.
    for (const key of Object.keys(saved)) if (same(row[key], sent[key])) row[key] = saved[key];
    originals.set(toRaw(row), { ...sent, ...saved });
  }
  async function save(rows: Row[]) {
    busy.value = true;
    try {
      return await runBulk(rows, saveRow, tr("Успешно изменено!"));
    } finally {
      busy.value = false;
    }
  }
  // Отмеченными остаются строки, которые не сохранились: с ошибкой в поле или отказом сервера
  const saveAll = async () => {
    const invalid = dirty.value.filter(hasErrors);
    selected.value = [...invalid, ...(await save(savable.value))].map((r) => r.id);
  };
  function cancel() {
    for (const row of dirty.value) {
      const original = originals.get(toRaw(row))!;
      for (const f of fields.value) row[f.name] = original[f.name];
    }
  }

  const removeSelected = () => {
    const rows = selectedRows.value;
    confirmDelete(tr("Удалить отмеченные строки: {0}?", [rows.length]), async () => {
      busy.value = true;
      try {
        selected.value = (await runBulk(rows, (r) => store.removeRow(r.id))).map((r) => r.id);
      } finally {
        busy.value = false;
      }
    });
  };

  return { selected, selectedRows, busy, fields, dirty, savable, isDirty, hasErrors, stateOf, track, save, saveAll, cancel, removeSelected };
}
export type BulkEdit = ReturnType<typeof useBulkEdit>;
