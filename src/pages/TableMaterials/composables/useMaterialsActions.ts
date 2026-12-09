import { ref } from "vue";
import { useMaterials } from "@/stores/Materials";
import type { MaterialTableRow, NewMaterialRow } from "@/stores/Materials";

export function useMaterialsActions() {
  const storeMaterials = useMaterials();
  const isProcessing = ref(false);

  async function handleAdd(item: NewMaterialRow) {
    // строка остаётся новой (с кнопкой «Добавить»), если бэк не сохранил
    if (!(await storeMaterials.handleAdd(item))) return;

    const row = storeMaterials.rows.find((el) => el.id === item.id);
    if (row) row.isCreated = false;
  }

  async function handleUpdate(row: MaterialTableRow) {
    try {
      await storeMaterials.handleUpdate(row);
      row.isChanged = false;
    } catch (error) {
      console.error("Ошибка при обновлении количества:", error);
    }
  }

  function allowOnlyNumbers(event: KeyboardEvent, column: string) {
    if (column === "name") return;
    const charCode = event.which ? event.which : event.keyCode;
    if (
      charCode !== 8 &&
      charCode !== 9 &&
      charCode !== 13 &&
      (charCode < 48 || charCode > 57)
    ) {
      event.preventDefault();
    }
  }

  function handlerFocusInput(row: MaterialTableRow) {
    row.isChanged = true;
  }

  async function clearTableMaterials() {
    await storeMaterials.clearTableMaterials();
    storeMaterials.rows = [];
  }

  return {
    handleAdd,
    handleUpdate,
    allowOnlyNumbers,
    handlerFocusInput,
    clearTableMaterials,
    isProcessing,
  };
}
