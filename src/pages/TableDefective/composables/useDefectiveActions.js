import { useDefective } from "@/stores/Defective";
import { confirmDelete } from "@/services/confirm";

export function useDefectiveActions() {
  const storeDefective = useDefective();

  async function handleUpdate(row) {
    try {
      await storeDefective.handleUpdateQuantity(row);
      row.isChanged = false;
    } catch (error) {
      console.error("Ошибка при обновлении количества:", error);
    }
  }

  const handleDelete = (row) =>
    confirmDelete(
      `Удалить брак «${row.name} ${row.length}X${row.width}X${row.thickness}»?`,
      () => storeDefective.handleDelete(row)
    );

  function handlerFocusInput(row) {
    row.isChanged = true;
  }

  return {
    handleUpdate,
    handleDelete,
    handlerFocusInput,
  };
}
