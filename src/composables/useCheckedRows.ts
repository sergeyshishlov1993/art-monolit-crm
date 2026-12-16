import { onScopeDispose } from "vue";
import { useSessionStorage } from "@vueuse/core";

// Отмеченные строки таблицы: переживают перезагрузку страницы, при уходе в другой раздел сбрасываются
export function useCheckedRows<T extends string | number = string | number>(table: string) {
  const key = `checked:${table}`;
  onScopeDispose(() => sessionStorage.removeItem(key), true);
  return useSessionStorage<T[]>(key, []);
}
