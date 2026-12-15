import { reactive } from "vue";
import { expect, test } from "vitest";
import { emptyRows, useVariants } from "./useVariants";
import type { CreatePreOrderDataTable } from "./useOrderData";

const setup = () => {
  const dataTable = reactive<CreatePreOrderDataTable>({ customer: {}, ...emptyRows() });
  return { dataTable, v: useVariants(dataTable, () => {}) };
};

test("строки вариантов не смешиваются, при сохранении у каждой — номер варианта", () => {
  const { dataTable, v } = setup();
  dataTable.rowsMaterials = [{ id: "a", name: "Арка", price: 100, quantity: 2 }];
  v.add();
  expect(v.active.value).toBe(2);
  expect(dataTable.rowsMaterials[0].name).toBe("Выбрать");
  dataTable.rowsMaterials[0].price = 30;
  v.open(1);
  expect(dataTable.rowsMaterials[0].name).toBe("Арка");
  expect(v.items.value.map((i) => [i.label, i.total])).toEqual([["Вариант 1", 200], ["Вариант 2", 30]]);
  expect(v.allRows().rowsMaterials.map((r) => [r.variant, r.price])).toEqual([[1, 100], [2, 30]]);
});

test("убранный вариант не сохраняется, новый не получает его номер", () => {
  const { v } = setup();
  v.add();
  v.add();
  v.remove(2);
  expect(v.variants.value).toEqual([1, 3]);
  v.remove(3);
  v.remove(1); // последний остаётся
  expect(v.variants.value).toEqual([1]);
  v.add();
  expect(v.variants.value).toEqual([1, 4]);
});

test("загрузка раскладывает строки, старые без номера — в первый вариант", () => {
  const { dataTable, v } = setup();
  v.load([1, 3], { rowsMaterials: [{ name: "А", price: "5" }, { name: "Б", price: "7", variant: 3 }], rowsServices: [], rowsWorks: [] }, 3);
  expect(dataTable.rowsMaterials.map((r) => r.name)).toEqual(["Б"]);
  expect(v.totalOf(1)).toBe(5);
  v.open(1);
  expect(dataTable.rowsMaterials.map((r) => r.name)).toEqual(["А"]);
});
