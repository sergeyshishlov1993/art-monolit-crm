import { expect, test } from "vitest";
import { contactLinks } from "./phone";

test("номер из маски и старый номер с нуля дают одни ссылки", () => {
  const links = contactLinks("+380(50)-852-05-94");
  expect(links).toEqual({
    call: "tel:+380508520594",
    Telegram: "https://t.me/+380508520594",
    Viber: "viber://chat?number=%2B380508520594",
    WhatsApp: "https://wa.me/380508520594",
  });
  expect(contactLinks("050 852 05 94")).toEqual(links);
});

test("неполный или пустой номер — кнопок нет", () => {
  expect(contactLinks("+380(50)-85")).toBeNull();
  expect(contactLinks(null)).toBeNull();
});
