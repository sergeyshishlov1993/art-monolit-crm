import { describe, expect, it, vi } from "vitest";
import { nextTick, reactive } from "vue";
import { runBulk } from "./bulk";
import { fieldError, useBulkEdit } from "@/composables/useBulkEdit";

it("runBulk: ошибка одной строки не останавливает остальные", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const done: number[] = [];
  const failed = await runBulk([1, 2, 3], async (n) => {
    if (n === 2) throw new Error("нет");
    done.push(n);
  });
  expect([done, failed]).toEqual([[1, 3], [2]]);
});

describe("useBulkEdit", () => {
  const setup = () => {
    const saveRow = vi.fn(async (id: string, changes: object) => {
      if (id === "c") throw new Error("нет");
      return { id, quantity: 7, ...changes }; // остаток на сервере уже другой
    });
    const store = reactive({
      columns: ["accountNumber", "name", "priceM2", "price", "quantity", "delete"].map((name) => ({ name, label: name })),
      rows: ["a", "b", "c"].map((id) => ({ id, name: id, priceM2: "100", price: "50", quantity: 5 })),
      saveRow,
      removeRow: async () => {},
    });
    return { store, saveRow, edit: useBulkEdit(store, "test") };
  };

  it("список загрузили заново — несохранённые правки на месте, отменённые не возвращаются", async () => {
    const { store, edit } = setup();
    const fresh = () => ["a", "b", "c"].map((id) => ({ id, name: id, priceM2: "100", price: "70", quantity: 5 }));
    edit.track(store.rows[0]);
    store.rows[0].price = "55.5";
    await nextTick();
    store.rows = fresh();
    await nextTick();
    expect(store.rows[0].price).toBe("55.5");
    expect(edit.stateOf(store.rows[0], "price")).toMatchObject({ ok: true, text: "Было: 70" });
    edit.cancel();
    await nextTick();
    store.rows = fresh();
    await nextTick();
    expect([store.rows[0].price, edit.dirty.value.length]).toEqual(["70", 0]);
  });

  it("поиск не снимает отметки и не прячет строку, которую правят", () => {
    const { store, edit } = setup();
    edit.selected.value = ["a"];
    edit.search.value = "  B ";
    expect(edit.found.value.map((r) => r.id)).toEqual(["b"]);
    expect(edit.selectedRows.value.map((r) => r.id)).toEqual(["a"]);
    edit.track(store.rows[1]);
    store.rows[1].name = "новое";
    expect(edit.found.value.map((r) => r.id)).toEqual(["b"]);
    edit.search.value = "нет такого";
    expect(edit.found.value).toEqual([]);
  });

  it("шлёт только изменённые поля, берёт остаток с сервера, неудачные оставляет отмеченными", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { store, saveRow, edit } = setup();
    edit.selected.value = ["a", "b", "c"];
    for (const row of store.rows) edit.track(row);
    Object.assign(store.rows[0], { price: "55", priceM2: "" });
    Object.assign(store.rows[1], { name: "3D стела", quantity: "" });
    store.rows[2].price = "60";
    expect(edit.stateOf(store.rows[0], "price")).toMatchObject({ ok: true, text: "Было: 50" });
    expect(edit.stateOf(store.rows[0], "name")).toBe(null);
    expect(edit.savable.value.map((r) => r.id)).toEqual(["a", "c"]);
    await edit.saveAll();
    expect(saveRow.mock.calls).toEqual([["a", { priceM2: null, price: 55 }], ["c", { price: 60 }]]);
    expect(store.rows[0].quantity).toBe(7);
    expect(edit.selected.value).toEqual(["b", "c"]); // ошибка в поле и отказ сервера
  });

  it("окно одной строки: сохранение и отмена не трогают черновик другой", async () => {
    const { store, saveRow, edit } = setup();
    const [a, b] = store.rows;
    for (const row of [a, b]) edit.track(row);
    a.quantity = 1;
    b.quantity = 2;
    edit.cancel([b]);
    expect([a.quantity, b.quantity]).toEqual([1, 5]);
    b.quantity = 3;
    await edit.saveAll([b]);
    expect(saveRow.mock.calls).toEqual([["b", { quantity: 3 }]]);
    expect(edit.dirty.value.map((r) => [r.id, r.quantity])).toEqual([["a", 1]]);
  });

  it("«Отменить» возвращает значения, фокус без правки — не правка", () => {
    const { store, edit } = setup();
    edit.track(store.rows[1]);
    expect(edit.dirty.value).toHaveLength(0);
    store.rows[1].name = "новое";
    expect(edit.dirty.value).toHaveLength(1);
    edit.cancel();
    expect(store.rows[1].name).toBe("b");
    expect(edit.dirty.value).toHaveLength(0);
  });
});

it("fieldError: обязательные поля, числа, предел заработка", () => {
  expect(fieldError("quantity", "")).toBe("Обязательное поле");
  expect(fieldError("price", "")).toBe(null);
  expect(fieldError("name", "3D стела")).toBe(null);
  expect([0, "8.5", "-1", "8.", "abc"].map((v) => !!fieldError("length", v))).toEqual([false, false, true, true, true]);
  expect([1000, 1001].map((v) => !!fieldError("earnings", v))).toEqual([false, true]);
});
