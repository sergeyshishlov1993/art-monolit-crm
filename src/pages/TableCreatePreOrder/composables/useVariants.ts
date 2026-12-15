import { computed, ref } from "vue";
import { rowsTotal, variantOf } from "@/utils/variants";
import type { CreatePreOrderDataTable } from "./useOrderData";
import { tr } from "@/i18n";

// Варианты просчёта. В dataTable лежат строки открытого варианта (с ними работают вкладки), строки остальных — в stash.
type Rows = Omit<CreatePreOrderDataTable, "customer">;
const MAX_VARIANTS = 20; // предел сервера

const emptyRow = () => ({ id: crypto.randomUUID(), accountNumber: 1, name: "Выбрать", price: 0 });
export const emptyRows = (): Rows => ({
  rowsMaterials: [{ ...emptyRow(), quantity: 1 }],
  rowsServices: [emptyRow()],
  rowsWorks: [emptyRow()],
});

export function useVariants(dataTable: CreatePreOrderDataTable, calcTotalPrice: () => void) {
  const variants = ref([1]);
  const active = ref(1);
  const stash = ref<Record<number, Rows>>({});

  const rowsOf = (n: number): Rows => {
    if (n !== active.value) return stash.value[n];
    const { rowsMaterials, rowsServices, rowsWorks } = dataTable;
    return { rowsMaterials, rowsServices, rowsWorks };
  };
  const totalOf = (n: number) => {
    const { rowsMaterials, rowsServices, rowsWorks } = rowsOf(n);
    return rowsTotal([...rowsMaterials, ...rowsServices, ...rowsWorks]);
  };
  const items = computed(() => variants.value.map((n, i) => ({ n, label: tr("Вариант {0}", [i + 1]), total: totalOf(n) })));

  function open(n: number) {
    if (n === active.value || !variants.value.includes(n)) return;
    stash.value[active.value] = rowsOf(active.value);
    active.value = n;
    Object.assign(dataTable, stash.value[n]);
    calcTotalPrice();
  }
  // Номер берём новый, даже если прежний вариант убрали: к старому номеру могли быть привязаны макеты.
  function add() {
    const n = Array.from({ length: MAX_VARIANTS }, (_, i) => i + 1).find((x) => !used.has(x));
    if (!n) return;
    used.add(n);
    stash.value[n] = emptyRows();
    variants.value.push(n);
    open(n);
  }
  const used = new Set([1]);
  const canAdd = computed(() => variants.value.length < MAX_VARIANTS && used.size < MAX_VARIANTS);
  function remove(n: number) {
    if (variants.value.length < 2) return;
    const rest = variants.value.filter((x) => x !== n);
    if (n === active.value) open(rest[0]);
    variants.value = rest;
    delete stash.value[n];
  }

  // Сохранённый просчёт: все строки приходят вместе, раскладываем по вариантам.
  function load(list: number[], all: Rows, openVariant?: number) {
    const own = (n: number): Rows => ({
      rowsMaterials: all.rowsMaterials.filter((r) => variantOf(r) === n),
      rowsServices: all.rowsServices.filter((r) => variantOf(r) === n),
      rowsWorks: all.rowsWorks.filter((r) => variantOf(r) === n),
    });
    variants.value = [...list];
    list.forEach((n) => used.add(n));
    stash.value = Object.fromEntries(list.map((n) => [n, own(n)]));
    active.value = openVariant && list.includes(openVariant) ? openVariant : list[0];
    Object.assign(dataTable, stash.value[active.value]);
    calcTotalPrice();
  }

  // Для сохранения: строки всех вариантов, у каждой — номер.
  const allRows = (): Rows => {
    const tagged = <K extends keyof Rows>(key: K) =>
      variants.value.flatMap((n) => (rowsOf(n)[key] as object[]).map((row) => ({ ...row, variant: n }))) as Rows[K];
    return { rowsMaterials: tagged("rowsMaterials"), rowsServices: tagged("rowsServices"), rowsWorks: tagged("rowsWorks") };
  };

  return { variants, active, items, canAdd, open, add, remove, load, allRows, totalOf };
}
