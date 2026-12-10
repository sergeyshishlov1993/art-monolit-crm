import { describe, it, expect } from "vitest";
import { toNumber, toMoney, round2, quantity } from "./money";

describe("money", () => {
  it("десятичные и пробелы", () => {
    expect(toNumber("150.50")).toBe(150.5);
    expect(toNumber("150,50")).toBe(150.5);
    expect(toNumber("1 250")).toBe(1250);
  });
  it("мусор и пусто → 0, без NaN", () => {
    expect(toNumber("abc")).toBe(0);
    expect(toNumber(undefined)).toBe(0);
  });
  it("количество: пусто → 1, 0 → 0", () => {
    expect(quantity("")).toBe(1);
    expect(quantity(null)).toBe(1);
    expect(quantity("0")).toBe(0);
    expect(quantity("2.5")).toBe(2.5);
  });
  it("округление до копеек", () => {
    expect(round2(0.1 + 0.2)).toBe(0.3);
    expect(round2(3 * 33.33)).toBe(99.99);
  });
  it("половина копейки — вверх, как в базе (DECIMAL)", () => {
    expect(round2(10.555)).toBe(10.56);
    expect(round2(1.005)).toBe(1.01);
    expect(round2(-10.555)).toBe(-10.56);
    expect(toMoney("10,555")).toBe(10.56);
  });
});
