import { expect, it, vi } from "vitest";
import { useTableManagement } from "./useTableManagement";

it("различает складские позиции с одинаковым названием и объединяет повторный выбор одной позиции", () => {
  const data = {
    rowsMaterials: [
      { id: "a", name: "Гранит", warehouseId: "warehouse-a", quantity: 2 },
      { id: "b", name: "Выбрать" },
      { id: "c", name: "Выбрать" },
    ],
    rowsDead: [],
    rowsServices: [],
    rowsWorks: [],
  };
  const { addSelectedValue } = useTableManagement(data, vi.fn(), vi.fn());
  addSelectedValue({ id: "b", name: "Гранит", warehouseId: "warehouse-b", quantity: 1 }, "rowsMaterials");
  addSelectedValue({ id: "c", name: "Гранит", warehouseId: "warehouse-a", quantity: 1 }, "rowsMaterials");
  expect(data.rowsMaterials.map((row) => [row.warehouseId, row.quantity])).toEqual([["warehouse-a", 3], ["warehouse-b", 1]]);
});
