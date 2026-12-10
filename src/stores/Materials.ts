import { defineStore } from "pinia";
import { ref } from "vue";
import { toast } from "vue-sonner";
import axios from "axios";
import { ApiUrl } from "@/services/api";
import type { TableColumn } from "@/types/table";
import type {
  Material,
  MaterialCreateResponse,
  MaterialDeleteResponse,
  MaterialsClearResponse,
  MaterialsListQuery,
  MaterialsListResponse,
  MaterialsTransferResponse,
  MaterialUpdateResponse,
} from "@/types/api";

// Строка таблицы с бэка + пометки из UI
export type MaterialTableRow = Material & { isChanged?: boolean };
// Поля окна добавления: значения — строки (пустые не передаются)
type MaterialForm = Partial<Record<keyof Material, string>>;

export const useMaterials = defineStore("materials", () => {
  const columns = ref<TableColumn[]>([
    {
      name: "accountNumber",
      required: true,
      label: "Номер",
      align: "left",
      field: "accountNumber",
      sortable: true,
    },
    {
      name: "name",
      align: "left",
      label: "Название",
      field: "name",
      sortable: true,
    },
    {
      name: "length",
      align: "left",
      label: "Длина",
      field: "length",
      sortable: true,
    },
    { name: "width", align: "left", label: "Ширина", field: "width" },
    {
      name: "thickness",
      align: "left",
      label: "Толщина",
      field: "thickness",
    },
    { name: "priceM2", align: "left", label: "Цена м2", field: "priceM2" },

    {
      name: "price",
      label: "Цена детали",
      align: "left",
      field: "price",
    },
    {
      name: "weight",
      align: "left",
      label: "Вес",
      field: "weight",
    },
    {
      name: "quantity",
      label: "Количество",
      align: "left",
      field: "quantity",
      sortable: true,
    },

    {
      name: "createdAt",
      label: "Дата",
      align: "left",
      field: (row: MaterialTableRow) => new Date(row.createdAt).getTime(),
      sortable: true,
      format: (val: number) => formatDate(val),
    },

    {
      name: "delete",
      label: "Удалить",
      align: "left",
      field: "delete",
      sortable: true,
    },
  ]);

  const rows = ref<MaterialTableRow[]>([]);

  function getCurrentDate() {
    const date = new Date();

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}.${month}.${year}`;
  }
  function formatDate(dateString: string | number | Date) {
    const date = new Date(dateString);

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}.${month}.${year}`;
  }
  function calculateTotalWeight() {
    return rows.value.reduce((total, row) => {
      // null и число тоже уходят в parseFloat/parseInt: NaN → 0, как и раньше
      const weight = parseFloat(row.weight as string) || 0;
      const count = parseInt(String(row.quantity), 10) || 0;
      return total + weight * count;
    }, 0);
  }

  async function clearTableMaterials() {
    try {
      await axios.delete<MaterialsClearResponse>(`${ApiUrl}/materials/clear`);

      toast.success("Успешно очишена таблицы Материалы");
    } catch (error) {
      console.error("ERROR", error);
    }
  }
  async function fetchMaterialsData(search?: string) {
    try {
      const params: MaterialsListQuery = {
        search: search,
      };
      const response = await axios.get<MaterialsListResponse>(`${ApiUrl}/materials`, {
        params,
      });

      rows.value = response.data.materials;
    } catch (error) {
      console.error("error", error);
    }
  }
  async function createItem(item: MaterialForm) {
    try {
      const { data } = await axios.post<MaterialCreateResponse>(`${ApiUrl}/materials/create`, { materialsData: item });
      rows.value.unshift(data.materials);
      toast.success("Успешно cоздано!");
      return true;
    } catch (error) {
      console.error("error", error);
      return false;
    }
  }
  async function handleUpdate(row: MaterialTableRow) {
    try {
      await axios.put<MaterialUpdateResponse>(`${ApiUrl}/materials/update/${row.id}`, {
        materialsData: row,
      });

      row.isChanged = false;

      toast.success("Успешно изменено!");
    } catch (error) {
      console.error("Ошибка обновления строки:", error);
    }
  }
  async function handleDelete(row: MaterialTableRow) {
    const index = rows.value.findIndex((item) => item.id === row.id);

    if (index !== -1) {
      rows.value.splice(index, 1);
    }
    try {
      await axios.delete<MaterialDeleteResponse>(
        `${ApiUrl}/materials/delete/${row.id}`
      );

      toast.success(`Позиция ${row.name} ${row.length}X${row.width}X${row.thickness} удалена!`);
    } catch (error) {
      console.error("Ошибка удаления:", error);
    }
  }
  async function transferDataToArrival() {
    try {
      await axios.post<MaterialsTransferResponse>(
        `${ApiUrl}/materials/transfer-to-arrival`
      );

      toast.success("Успешно внесено в приход");
    } catch (error) {
      console.error("ERROR", error);
    }
  }

  return {
    columns,
    rows,
    formatDate,
    calculateTotalWeight,
    clearTableMaterials,
    getCurrentDate,
    fetchMaterialsData,
    createItem,
    handleUpdate,
    handleDelete,
    transferDataToArrival,
  };
});
