import { onScopeDispose, ref } from "vue";
import { useSessionStorage } from "@vueuse/core";
import type { AxiosError } from "axios";
import { runBulk } from "@/utils/bulk";

// Данные таблицы, которые переживают перезагрузку страницы; при уходе в другой раздел сбрасываются
export function useTableSession<T extends object>(key: string, initial: T) {
  onScopeDispose(() => sessionStorage.removeItem(key), true);
  return useSessionStorage<T>(key, initial);
}

// Отмеченные строки списка со страницами: отметка держится и на строках, которых сейчас нет на экране.
// fetchRow — строка с сервера; null — действие к ней больше не относится.
export function useCheckedRows<T extends { id: string }>(table: string, rows: () => T[], fetchRow: (id: string) => Promise<T | null>) {
  const checked = useTableSession<(string | number)[]>(`checked:${table}`, []);
  const busy = ref(false);

  // Отмеченные строки для действия: с других страниц — свежие с сервера, удалённые теряют отметку.
  // Не загрузились — пусто, ничего не делаем (причину показывает общий перехватчик axios).
  const load = (id: string) =>
    fetchRow(id).catch((error: AxiosError) => {
      if (error.response?.status === 404) return null;
      throw error;
    });
  async function getChecked() {
    busy.value = true;
    try {
      const found = await Promise.all(checked.value.map((id) => rows().find((r) => r.id === id) ?? load(String(id))));
      const list = found.filter((r) => r !== null) as T[];
      checked.value = list.map((r) => r.id);
      return list;
    } catch {
      return [];
    } finally {
      busy.value = false;
    }
  }
  // Действие по строкам; отмеченными остаются те, с которыми не получилось
  async function run(list: T[], action: (row: T) => Promise<unknown>) {
    busy.value = true;
    checked.value = (await runBulk(list, action)).map((r) => r.id);
    busy.value = false;
  }
  const uncheck = (id: string) => (checked.value = checked.value.filter((x) => x !== id));

  return { checked, busy, getChecked, run, uncheck };
}
