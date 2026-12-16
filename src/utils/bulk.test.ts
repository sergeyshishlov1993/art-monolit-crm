import { describe, expect, it, vi } from "vitest";
import { reactive } from "vue";
import { addPercent, runBulk } from "./bulk";
import { useBulkEdit } from "@/composables/useBulkEdit";

describe("addPercent", () => {
  it("округляет до гривны, пустую цену не трогает", () => {
    expect(addPercent("1000.5", 10)).toBe(1101);
    expect(addPercent(110, -5)).toBe(105);
    expect(addPercent(150, 15)).toBe(173); // 172.5
    expect(addPercent("", 10)).toBe("");
    expect(addPercent(null, 10)).toBe(null);
  });
});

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
    return { store, saveRow, edit: useBulkEdit(store) };
  };

  it("шлёт только изменённые поля, берёт остаток с сервера, неудачные оставляет отмеченными", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { store, saveRow, edit } = setup();
    edit.selected.value = ["a", "c"];
    edit.changePrices(10);
    expect(edit.dirty.value.map((r) => r.id)).toEqual(["a", "c"]);
    await edit.saveAll();
    expect(saveRow.mock.calls[0]).toEqual(["a", { priceM2: 110, price: 55 }]);
    expect(store.rows[0].quantity).toBe(7);
    expect(edit.selected.value).toEqual(["c"]);
    expect(edit.dirty.value.map((r) => r.id)).toEqual(["c"]);
  });

  it("«Отменить» возвращает значения, фокус без правки — не правка", () => {
    const { store, edit } = setup();
    edit.track(store.rows[1]);
    expect(edit.dirty.value).toHaveLength(0);
    edit.selected.value = ["b"];
    edit.setField("name", "новое");
    expect(edit.dirty.value).toHaveLength(1);
    edit.cancel();
    expect(store.rows[1].name).toBe("b");
    expect(edit.dirty.value).toHaveLength(0);
  });
});
