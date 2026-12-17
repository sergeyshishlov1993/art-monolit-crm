import { describe, expect, it } from "vitest";
import { useValidation } from "./useValidation";

describe("validateCustomerData", () => {
  const { validateCustomerData } = useValidation();
  const filled = { name: "Памятник", first_name: "Иван", phone: "+380", isPublic: false };

  it("пустая «Памятник на сайте» не мешает сохранить", () => {
    expect(validateCustomerData({ ...filled, siteUrl: null })).toBe(true);
    expect(validateCustomerData({ ...filled, siteUrl: "" })).toBe(true);
  });

  it("сроки необязательны", () => {
    expect(validateCustomerData({ ...filled, readyDate: null, installDate: "" })).toBe(true);
    expect(validateCustomerData({ ...filled, installDate: "2026-12-16", installTime: "" })).toBe(false); // день без времени
    expect(validateCustomerData({ ...filled, installDate: "2026-12-16", installTime: "10:00" })).toBe(true);
  });

  it("пустое обязательное поле — нельзя", () => {
    expect(validateCustomerData({ ...filled, phone: " " })).toBe(false);
  });
});

it("эпитафия и место захоронения необязательны", () => {
  const { validateCustomerData, validationTable } = useValidation();
  expect(validateCustomerData({ name: "Памятник", burialCemetery: null, burialSection: "", burialRow: "", burialPlot: null })).toBe(true);
  expect(validationTable([{ deadName: "Іван", epitaph: "" }], "Умерший")).toBe(true);
  expect(validationTable([{ deadName: "", epitaph: "Пам'ятаємо" }], "Умерший")).toBe(false);
});
