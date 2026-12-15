import { tr } from "@/i18n";

// Обратный отсчёт до «Перезвонить»: «через 2 дн 3 ч», «через 1 ч 05 мин», «через 4 мин», «пора звонить».
export function countdown(target: string | Date, now: number = Date.now()): string {
  const minutes = Math.ceil((new Date(target).getTime() - now) / 60_000);
  if (minutes <= 0) return tr("пора звонить");
  const d = Math.floor(minutes / 1440);
  const h = Math.floor((minutes % 1440) / 60);
  const m = minutes % 60;
  if (d) return tr("через {0} дн{1}", [d, h ? tr(" {0} ч", [h]) : ""]);
  if (h) return tr("через {0} ч {1} мин", [h, String(m).padStart(2, "0")]);
  return tr("через {0} мин", [m]);
}
