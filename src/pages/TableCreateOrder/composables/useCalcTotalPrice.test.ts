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

describe("useCalcTotalPrice — ввод денег", () => {
  const calc = () => {
    const c = useCalcTotalPrice({ rowsMaterials: [{ price: "100.50", quantity: "" }], rowsServices: [], rowsWorks: [] });
    c.calcTotalPrice();
    return c;
  };

  it("скидка с копейками не превращается в 15050", () => {
    const c = calc();
    c.calcFinalPrice({ target: { value: "50.25" } }, "sale");
    expect(c.sale.value).toBe(50.25);
    expect(c.finalPrice.value).toBe(50.25);
  });

  it("пустое количество = 1, ноль = 0", () => {
    expect(calc().totalPrice.value).toBe(100.5);
    const c = useCalcTotalPrice({ rowsMaterials: [{ price: "100", quantity: "0" }], rowsServices: [], rowsWorks: [] });
    c.calcTotalPrice();
    expect(c.totalPrice.value).toBe(0);
  });
});
