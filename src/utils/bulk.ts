import { toast } from "vue-sonner";
import { tr } from "@/i18n";
import { toNumber } from "@/utils/money";

// Одно действие по многим строкам: запросы по очереди, ошибка одной строки не останавливает остальные.
// Возвращает строки, с которыми не получилось (причину показывает общий перехватчик axios).
// done — свой текст успеха, когда строка одна.
export async function runBulk<T>(rows: T[], action: (row: T) => Promise<unknown>, done?: string) {
  const failed: T[] = [];
  for (const row of rows) {
    try {
      await action(row);
    } catch (error) {
      console.error(error);
      failed.push(row);
    }
  }
  const ok = rows.length - failed.length;
  if (failed.length) {
    if (rows.length > 1) toast.warning(tr("Готово: {0}, не получилось: {1}", [ok, failed.length]));
  } else if (ok) toast.success(done && ok === 1 ? done : tr("Готово: {0}", [ok]));
  return failed;
}

// Цена ± процент, до целой гривны. Пустая цена остаётся пустой.
export const addPercent = (price: string | number | null | undefined, percent: number) =>
  price === "" || price == null ? price : Math.round(Number(((toNumber(price) * (100 + percent)) / 100).toPrecision(12)));
