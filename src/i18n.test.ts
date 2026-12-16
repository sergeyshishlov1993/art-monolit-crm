import { readdirSync, readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import uk from "@/locales/uk.json";

const dict = uk as Record<string, string>;
const holes = (s: string) => [...new Set(s.match(/\{\d\}/g))].sort();
// Все ключи из кода: $t("…"), $t('…'), tr("…")
const used = readdirSync("src", { recursive: true, encoding: "utf8" })
  .filter((f) => /\.(vue|ts)$/.test(f) && !f.startsWith("i18n") && !f.includes(".test."))
  .flatMap((f) => [...readFileSync(`src/${f}`, "utf8").matchAll(/(?:\$t|\btr)\(\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/g)])
  .map((m) => (m[1] ?? m[2]).replace(/\\(.)/g, "$1").replace(/&quot;/g, '"'));

let i18n: typeof import("./i18n");
beforeAll(async () => {
  vi.stubGlobal("localStorage", { getItem: () => "uk" });
  vi.resetModules();
  i18n = await import("./i18n");
});

describe("украинский перевод", () => {
  it("есть у каждого текста из кода", () => {
    expect(used.length).toBeGreaterThan(800);
    expect([...new Set(used)].filter((key) => !(key in dict))).toEqual([]);
  });

  it("сохраняет подстановки и собирается без ошибок", () => {
    for (const [key, text] of Object.entries(dict)) {
      expect(holes(text), key).toEqual(holes(key));
      expect(i18n.tr(key, ["А", "Б", "В", "Г"]), key).not.toMatch(/\{/);
    }
  });

  it("тексты сервера: известные переводит, чужие оставляет", () => {
    expect(i18n.trData("Завтра установка в 10:30: заказ №CA-154 — Ірина, Черкаси")).toBe("Завтра встановлення о 10:30: замовлення №CA-154 — Ірина, Черкаси");
    expect(i18n.trData("Заказ №CA-1 застрял: «Бетонирование» 9 дн.")).toBe("Замовлення №CA-1 застрягло: «Бетонування» 9 дн.");
    expect(i18n.trData("Сохранён: Сумма: 1000 → 1200; Скидка: — → 100")).toBe("Збережено: Сума: 1000 → 1200; Знижка: — → 100");
    expect(i18n.trData("Оплата +500 ₴ (наличные) — оплачен полностью")).toBe("Оплата +500 ₴ (готівка) — оплачено повністю");
    expect(i18n.trData("Из отменённого заказа №КО-2")).toBe("Зі скасованого замовлення №КО-2");
    expect(i18n.trData("Из архивного заказа №КО-2")).toBe("З архівного замовлення №КО-2");
    expect(i18n.trData("Убрано из заказа №КО-2")).toBe("Прибрано із замовлення №КО-2");
    expect(i18n.trData("Имя: слишком длинный текст")).toBe("Імʼя: занадто довгий текст");
    expect(i18n.trData("Сумма: нужно число")).toBe("Сума: потрібне число");
    expect(i18n.trData("Скидка: не больше 9 999 999 999,99")).toBe("Знижка: не більше 9 999 999 999,99");
    expect(i18n.trData("Установка: неверная дата; Укажите время установки")).toBe("Встановлення: неправильна дата; Вкажіть час встановлення");
    expect(i18n.trData("Сохранён (позиции, фото)")).toBe("Збережено (позиції, фото)");
    expect(i18n.trData("Время установки: неверное время")).not.toMatch(/ы|неверн/);
    expect(i18n.trData("Іван {0} @ком|а")).toBe("Іван {0} @ком|а");
  });
});
