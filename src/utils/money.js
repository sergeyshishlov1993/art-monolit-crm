// Деньги и количества из полей ввода: "1 250,50" → 1250.5; мусор → 0. Итоги — до копеек.
export const toNumber = (value) => {
  const n = parseFloat(String(value ?? "").replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

export const round2 = (n) => Math.round(n * 100) / 100;

// Пустое количество = 1 шт., а явный 0 остаётся 0.
export const quantity = (value) => (value === "" || value == null ? 1 : toNumber(value));

export const formatMoney = (value) => toNumber(value).toLocaleString("ru-RU");
