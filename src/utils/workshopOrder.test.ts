import { expect, test } from "vitest";
import type { OrderWithRelations } from "@/types/api";
import { burialText, isImageFile, workshopSections } from "./workshopOrder";

const order = {
  first_name: "Ірина", second_name: "Коваль", phone: "+380(50)-852-05-94", comment: "Без блеска", readyDate: "2027-01-20", totalPrice: "98765",
  burialCemetery: "Южное", burialPlot: "12",
  OrderDeads: [
    { deadSecondName: "Коваль", deadName: "Петро", deadSurName: "Іванович", deadDateBirth: "01.02.1950", deadDateDeath: "03.04.2025", epitaph: "Пам'ятаємо" },
    { deadSecondName: "Коваль", deadName: "Ганна", deadSurName: "Петрівна", deadDateBirth: "05.06.1952", deadDateDeath: "07.08.2026" },
  ],
  OrderMaterials: [{ name: "Стела", price: "98765", length: 100, width: 50, thickness: 8, quantity: 2 }, { name: "Выбрать" }],
  OrderWorks: [{ name: "Портрет", price: "98765", parentTitle: "На стелі" }],
  OrderServices: [{ name: "Доставка", price: "98765" }],
} as unknown as OrderWithRelations;
const text = (o: OrderWithRelations, title: string) => workshopSections(o).find((s) => s.title === title)!.text;

test("наряд: все данные заказа, без цен", () => {
  expect(text(order, "Готовность")).toBe("20.01.2027");
  expect(text(order, "Заказчик")).toBe("Ірина Коваль\n+380(50)-852-05-94");
  expect(text(order, "Умерший")).toBe("Коваль Петро Іванович\n01.02.1950 – 03.04.2025\nЭпитафия: Пам'ятаємо\n\nКоваль Ганна Петрівна\n05.06.1952 – 07.08.2026");
  expect(text(order, "Материалы")).toBe("Стела — 100×50×8 — 2 шт");
  expect(text(order, "Виды работ")).toBe("На стелі: Портрет");
  expect(JSON.stringify(workshopSections(order))).not.toContain("98765");
});

test("старый заказ без новых полей", () => {
  const old = { ...order, readyDate: null, burialCemetery: null, burialPlot: null, comment: null, OrderDeads: [] };
  expect(text(old, "Место захоронения")).toBe("");
  expect(text(old, "Умерший")).toBe("");
  expect(burialText(order)).toBe("Кладбище: Южное, Место: 12");
});

test("PSD в наряд не попадает", () => {
  expect(["uploads/a.psd", "uploads/b.JPG", "uploads/c.webp"].filter(isImageFile)).toEqual(["uploads/b.JPG", "uploads/c.webp"]);
});
