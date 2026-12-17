import { describe, expect, it } from "vitest";
import { USER_DOCS, visibleDocs } from "./userDocs";

const titles = (has: string[], owner = false, q = "") =>
  visibleDocs(USER_DOCS, (k) => owner || has.includes(k), owner, q).map((s) => s.title);

describe("visibleDocs", () => {
  it("кладовщик видит общее и свои разделы, без заказов и владельца", () => {
    expect(titles(["warehouse", "arrival"])).toEqual(["Как устроена CRM", "Главная", "Колокольчик", "Склад", "Приход"]);
  });

  it("владелец видит всё", () => {
    expect(titles([], true)).toHaveLength(USER_DOCS.length);
  });

  it("поиск: по заголовку — раздел целиком, по тексту — только совпавшие пункты", () => {
    const found = visibleDocs(USER_DOCS, () => true, true, "оплаты");
    expect(found.find((s) => s.title === "Оплаты")?.items).toHaveLength(4);
    expect(found.find((s) => s.title === "Как устроена CRM")?.items).toEqual([USER_DOCS[0].items[0]]);
  });
});
