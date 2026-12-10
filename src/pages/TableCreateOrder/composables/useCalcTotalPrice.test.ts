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

describe("useCalcTotalPrice — копейки как в базе", () => {
  it("цена с 3 знаками: итог = цена до копеек × кол-во", () => {
    const c = useCalcTotalPrice({ rowsMaterials: [{ price: "10.555", quantity: "2" }], rowsServices: [], rowsWorks: [] });
    c.calcTotalPrice();
    expect(c.totalPrice.value).toBe(21.12);
    c.calcFinalPrice({ target: { value: "2.555" } }, "sale");
    expect(c.sale.value).toBe(2.56);
    expect(c.finalPrice.value).toBe(18.56);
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

  it("скидка и предоплата больше суммы урезаются, итог не уходит в минус", () => {
    const c = calc();
    c.calcFinalPrice({ target: { value: "3230232" } }, "sale");
    expect(c.sale.value).toBe(100.5);
    expect(c.finalPrice.value).toBe(0);
    c.calcFinalPrice({ target: { value: "60" } }, "sale");
    c.calcFinalPrice({ target: { value: "999" } }, "prepayment");
    expect(c.prepayment.value).toBe(40.5);
    expect(c.finalPrice.value).toBe(0);
  });

  it("пустое количество = 1, ноль = 0", () => {
    expect(calc().totalPrice.value).toBe(100.5);
    const c = useCalcTotalPrice({ rowsMaterials: [{ price: "100", quantity: "0" }], rowsServices: [], rowsWorks: [] });
    c.calcTotalPrice();
    expect(c.totalPrice.value).toBe(0);
  });

  it("незаполненная строка выбора не увеличивает сумму", () => {
    const c = useCalcTotalPrice({ rowsMaterials: [{ name: "Выбрать", price: 700, quantity: 1 }], rowsServices: [], rowsWorks: [] });
    c.calcTotalPrice();
    expect(c.totalPrice.value).toBe(0);
  });
});
