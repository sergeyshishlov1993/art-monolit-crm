import { onUnmounted } from "vue";
import type { Ref } from "vue";

// Строка вкладки; у работ в data есть строки-заголовки групп (header)
export type TabRow = { header?: string; [field: string]: unknown };
type UpdateRowsEmit = (event: "updateRows", tableName: string, rows: TabRow[]) => void;

export function useTableState(
  history: Ref<string[]>,
  data: Ref<TabRow[]>,
  tableName: string,
  calcTotalPrice: () => void,
  emit: UpdateRowsEmit
) {
  const saveState = () => {
    history.value.push(JSON.stringify(data.value));
  };

  function undo() {
    if (history.value.length > 0) {
      data.value = JSON.parse(history.value.pop()!); // длину проверили выше

      if (tableName === "rowsWorks") {
        emit(
          "updateRows",
          tableName,
          data.value.filter((el) => !el.header)
        );
      } else {
        emit("updateRows", tableName, data.value);
      }

      calcTotalPrice();
    }
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "z") {
      event.preventDefault();
      undo();
    }
  };

  window.addEventListener("keydown", handleKeyDown);

  onUnmounted(() => {
    window.removeEventListener("keydown", handleKeyDown);
  });

  return {
    saveState,
    undo,
  };
}
