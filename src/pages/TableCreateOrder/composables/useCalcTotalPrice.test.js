import { describe, it, expect } from "vitest";
import { useCalcTotalPrice } from "./useCalcTotalPrice";

describe("useCalcTotalPrice", () => {
  it("итог = материалы (цена × кол-во) + услуги + работы, минус скидка и предоплата", () => {
    const calc = useCalcTotalPrice({
      rowsMaterials: [{ price: "100", quantity: "2" }],
      rowsServices: [{ price: "50" }],
      rowsWorks: [{ price: "30" }],
    });
    calc.sale.value = 20;
    calc.prepayment.value = 10;
    calc.calcTotalPrice();

    expect(calc.totalPrice.value).toBe(280);
    expect(calc.finalPrice.value).toBe(250);
  });
});
