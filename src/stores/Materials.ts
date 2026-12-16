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
import { tr } from "@/i18n";

// Строка таблицы с бэка
export type MaterialTableRow = Material;
// Поля окна добавления: значения — строки (пустые не передаются)
type MaterialForm = Partial<Record<keyof Material, string>>;

export const useMaterials = defineStore("materials", () => {
  const columns = ref<TableColumn[]>([
    {
      name: "accountNumber",
      required: true,
      label: tr("Номер"),
      align: "left",
      field: "accountNumber",
      sortable: true,
    },
    {
      name: "name",
      align: "left",
      label: tr("Название"),
      field: "name",
      sortable: true,
    },
    {
      name: "length",
      align: "left",
      label: tr("Длина"),
      field: "length",
      sortable: true,
    },
    { name: "width", align: "left", label: tr("Ширина"), field: "width" },
    {
      name: "thickness",
      align: "left",
      label: tr("Толщина"),
      field: "thickness",
    },
    { name: "priceM2", align: "left", label: tr("Цена м2"), field: "priceM2" },

    {
      name: "price",
      label: tr("Цена детали"),
      align: "left",
      field: "price",
    },
    {
      name: "weight",
      align: "left",
      label: tr("Вес"),
      field: "weight",
    },
    {
      name: "quantity",
      label: tr("Количество"),
      align: "left",
      field: "quantity",
      sortable: true,
    },

    {
      name: "createdAt",
      label: tr("Дата"),
      align: "left",
      field: (row: MaterialTableRow) => new Date(row.createdAt).getTime(),
      sortable: true,
      format: (val: number) => formatDate(val),
    },

    {
      name: "delete",
      label: tr("Удалить"),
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

      toast.success(tr("Успешно очишена таблицы Материалы"));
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
      toast.success(tr("Успешно cоздано!"));
      return true;
    } catch (error) {
      console.error("error", error);
      return false;
    }
  }
  // Запросы массовой правки (useBulkEdit): ошибку обрабатывает вызывающий
  async function saveRow(id: string, changes: Partial<Material>) {
    const { data } = await axios.put<MaterialUpdateResponse>(`${ApiUrl}/materials/update/${id}`, { materialsData: changes });
    return data.material;
  }
  async function removeRow(id: string) {
    await axios.delete<MaterialDeleteResponse>(`${ApiUrl}/materials/delete/${id}`);
    rows.value = rows.value.filter((row) => row.id !== id);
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

      toast.success(tr("Позиция {0} {1}X{2}X{3} удалена!", [row.name, row.length, row.width, row.thickness]));
    } catch (error) {
      console.error("Ошибка удаления:", error);
    }
  }
  async function transferDataToArrival() {
    try {
      await axios.post<MaterialsTransferResponse>(
        `${ApiUrl}/materials/transfer-to-arrival`
      );

      toast.success(tr("Успешно внесено в приход"));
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
    saveRow,
    removeRow,
    handleDelete,
    transferDataToArrival,
  };
});
