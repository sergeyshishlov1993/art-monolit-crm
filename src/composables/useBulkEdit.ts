import { computed, ref, shallowReactive, toRaw } from "vue";
import { confirmDelete } from "@/services/confirm";
import type { TableColumn } from "@/types/table";
import { addPercent, runBulk } from "@/utils/bulk";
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
const same = (a: unknown, b: unknown) => String(a ?? "") === String(b ?? "");

// Правка строк в таблице: отметки, общие действия, «сохранить все» и «отменить».
// До сохранения правки только на экране; на сервер уходят лишь изменённые поля — чужой остаток не перезапишется.
export function useBulkEdit(store: EditableStore) {
  const selected = ref<string[]>([]);
  const busy = ref(false);
  // Строка до правок. Ключ — сам объект: после перезапроса списка строки новые и правок у них нет
  const originals = shallowReactive(new Map<Row, Row>());

  const fields = computed(() => store.columns.filter((c) => !READONLY.includes(c.name)));
  const selectedRows = computed(() => store.rows.filter((r) => selected.value.includes(r.id)));

  // Вызывается до первой правки строки (фокус в ячейке, общее действие)
  const track = (row: Row) => {
    if (!originals.has(toRaw(row))) originals.set(toRaw(row), { ...toRaw(row) });
  };
  const changesOf = (row: Row) => {
    const original = originals.get(toRaw(row));
    if (!original) return {};
    return Object.fromEntries(fields.value.filter((f) => !same(row[f.name], original[f.name])).map((f) => [f.name, row[f.name]]));
  };
  const isDirty = (row: Row) => Object.keys(changesOf(row)).length > 0;
  const dirty = computed(() => store.rows.filter(isDirty));

  function setField(name: string, value: string | number) {
    for (const row of selectedRows.value) {
      track(row);
      row[name] = value;
    }
  }
  function changePrices(percent: number) {
    for (const row of selectedRows.value) {
      track(row);
      row.priceM2 = addPercent(row.priceM2, percent);
      row.price = addPercent(row.price, percent);
    }
  }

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
  // Несохранённые строки остаются отмеченными
  const saveAll = async () => {
    selected.value = (await save(dirty.value)).map((r) => r.id);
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

  return { selected, selectedRows, busy, fields, dirty, isDirty, track, setField, changePrices, save, saveAll, cancel, removeSelected };
}
export type BulkEdit = ReturnType<typeof useBulkEdit>;
