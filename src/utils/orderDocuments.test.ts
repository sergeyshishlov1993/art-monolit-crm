import { expect, test } from "vitest";
import type { OrderWithRelations } from "@/types/api";
import { documentDefinition, documentTotal, orderDocument } from "./orderDocuments";

const order = {
  order_number: "за-125", first_name: "Петро", second_name: "Іваненко", phone: "+380(00)-000-00-00", address: "Запоріжжя", sale: "600.00", prepayment: "10000.00",
  OrderMaterials: [{ name: "Стела", price: "9800.00", quantity: 1, length: 100, width: 50, thickness: 8 }, { name: "Тумба", price: "1300.00", quantity: 2 }, { name: "Выбрать", price: "0" }],
  OrderWorks: [{ name: "Портрет", price: "4700.00", parentTitle: "На стелі" }],
  OrderServices: [{ name: "Встановлення", price: "7500.00" }],
} as unknown as OrderWithRelations;
const company = { name: "ФОП Тест", code: "", iban: "", bank: "", tax: "" };

test("счёт — остаток, акт — вся стоимость со скидкой", () => {
  const invoice = orderDocument("invoice", order, company, "2026-12-17");
  expect([invoice.total, documentTotal(invoice)]).toEqual([24600, 14000]);
  expect(documentTotal(orderDocument("act", order, company, "2026-12-17"))).toBe(24000);
  expect(invoice.groups.map((g) => g.rows.map((r) => [r.name, r.sum]))).toEqual([[["Стела (100×50×8)", 9800], ["Тумба", 2600]], [["На стелі: Портрет", 4700]], [["Встановлення", 7500]]]);
  expect(invoice.client).toBe("Іваненко Петро\n+380(00)-000-00-00\nЗапоріжжя");
});

test("в документе сумма прописью и линия вместо пустого реквизита", () => {
  const text = JSON.stringify(documentDefinition(orderDocument("invoice", order, company, "2026-12-17"), "logo"));
  expect(text).toContain("Рахунок № ЗА-125");
  expect(text).toContain("17 грудня 2026");
  expect(text).toContain("чотирнадцять тисяч гривень 00 копійок");
  expect(text).toContain("ФОП Тест");
  expect(text).toContain("Код: ____");
});
