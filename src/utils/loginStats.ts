import { dateLocale } from "@/i18n";

// Попытки входа по часам (GET /owner/login-stats) → столбцы графика в часовом поясе браузера.
export interface LoginStat {
  hour: string;
  ok: number;
  failed: number;
}

// days = 1 — последние 24 часа по часам, иначе — последние N дней по дням. Пустые столбцы остаются нулями.
export function loginBuckets(stats: LoginStat[], days: number, now = new Date()) {
  const hourly = days === 1;
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), hourly ? d.getHours() : 0).getTime();
  const length = hourly ? 24 : days;
  const buckets = Array.from({ length }, (_, i) => {
    const back = length - 1 - i;
    const at = hourly ? startOf(now) - back * 36e5 : new Date(now.getFullYear(), now.getMonth(), now.getDate() - back).getTime();
    return { at, ok: 0, failed: 0 };
  });
  const byStart = new Map(buckets.map((b) => [b.at, b]));
  for (const s of stats) {
    const bucket = byStart.get(startOf(new Date(s.hour)));
    if (!bucket) continue;
    bucket.ok += s.ok;
    bucket.failed += s.failed;
  }
  const label = (at: number) =>
    hourly
      ? new Date(at).toLocaleTimeString(dateLocale, { hour: "2-digit", minute: "2-digit" })
      : new Date(at).toLocaleDateString(dateLocale, { day: "2-digit", month: "2-digit" });
  return { labels: buckets.map((b) => label(b.at)), ok: buckets.map((b) => b.ok), failed: buckets.map((b) => b.failed) };
}
