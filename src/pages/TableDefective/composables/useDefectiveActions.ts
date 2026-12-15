import { useDefective } from "@/stores/Defective";
import type { DefectiveRow } from "@/stores/Defective";
import { confirmDelete } from "@/services/confirm";
import { tr } from "@/i18n";

export function useDefectiveActions() {
  const storeDefective = useDefective();

  async function handleUpdate(row: DefectiveRow) {
    try {
      await storeDefective.handleUpdateQuantity(row);
      row.isChanged = false;
    } catch (error) {
      console.error("Ошибка при обновлении количества:", error);
    }
  }

  const handleDelete = (row: DefectiveRow) =>
    confirmDelete(
      tr("Удалить брак «{0} {1}X{2}X{3}»?", [row.name, row.length, row.width, row.thickness]),
      () => storeDefective.handleDelete(row)
    );

  function handlerFocusInput(row: DefectiveRow) {
    row.isChanged = true;
  }

  return {
    handleUpdate,
    handleDelete,
    handlerFocusInput,
  };
}
