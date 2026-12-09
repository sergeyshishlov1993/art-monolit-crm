// Деньги и количества из полей ввода: "1 250,50" → 1250.5; мусор → 0. Итоги — до копеек.
export const toNumber = (value: string | number | null | undefined) => {
  const n = parseFloat(String(value ?? "").replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

export const round2 = (n: number) => Math.round(n * 100) / 100;

// Пустое количество = 1 шт., а явный 0 остаётся 0.
export const quantity = (value: string | number | null | undefined) => (value === "" || value == null ? 1 : toNumber(value));

export const formatMoney = (value: string | number | null | undefined) => toNumber(value).toLocaleString("ru-RU");
