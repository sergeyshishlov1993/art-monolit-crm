import { tr } from "@/i18n";

// Сроки заказа: даты без времени (ГГГГ-ММ-ДД), «сегодня» — по Киеву.
type Dates = { status?: string | null; archivedAt?: string | null; readyDate?: string | null; installDate?: string | null; installTime?: string | null };

export const kyivToday = (now = new Date()) => now.toLocaleDateString("sv-SE", { timeZone: "Europe/Kyiv" });
export const formatDay = (day: string) => day.split("-").reverse().join(".");

// Готовность просрочена, пока заказ не дошёл до «Установки»; установка — пока не «Завершен».
export function orderDates(order: Dates, today = kyivToday()) {
  const closed = !!order.archivedAt || order.status === "completed" || order.status === "cancelled";
  const item = (label: string, day: string | null | undefined, done: boolean, time?: string | null) =>
    day ? [{ label, day: [formatDay(day), time].filter(Boolean).join(" "), overdue: !done && day < today }] : [];
  return [
    ...item(tr("Готовность"), order.readyDate, closed || order.status === "installation"),
    ...item(tr("Установка"), order.installDate, closed, order.installTime),
  ];
}

// Недели месяца (Пн–Вс) с днями соседних месяцев по краям: ["2026-11-30", …]. month — "2026-12".
export function monthDays(month: string) {
  const [y, m] = month.split("-").map(Number);
  const first = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const total = Math.ceil((first + new Date(Date.UTC(y, m, 0)).getUTCDate()) / 7) * 7;
  return Array.from({ length: total }, (_, i) => new Date(Date.UTC(y, m - 1, 1 - first + i)).toISOString().slice(0, 10));
}
export function shiftMonth(month: string, by: number) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}
