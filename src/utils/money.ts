import { dateLocale } from "@/i18n";

// Деньги и количества из полей ввода: "1 250,50" → 1250.5; мусор → 0. Итоги — до копеек.
export const toNumber = (value: string | number | null | undefined) => {
  const n = parseFloat(String(value ?? "").replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

// До копеек, половина — вверх (от нуля), как округляет база DECIMAL: 10.555 → 10.56.
// toPrecision(15) снимает двоичный шум умножения (10.555 * 100 = 1055.4999999999998).
export const round2 = (n: number) => {
  const r = Math.round(Number((Math.abs(n) * 100).toPrecision(15))) / 100;
  return n < 0 ? -r : r;
};

// Деньги из поля → число до копеек (то же, что сохранит база).
export const toMoney = (value: string | number | null | undefined) => round2(toNumber(value));

// Пустое количество = 1 шт., а явный 0 остаётся 0.
export const quantity = (value: string | number | null | undefined) => (value === "" || value == null ? 1 : toNumber(value));

export const formatMoney = (value: string | number | null | undefined) => toNumber(value).toLocaleString(dateLocale);

// Сумма с валютой. Валюта у заказов одна — гривна (поля валюты в БД нет).
export const formatUAH = (value: string | number | null | undefined) => `${formatMoney(value)} ₴`;
