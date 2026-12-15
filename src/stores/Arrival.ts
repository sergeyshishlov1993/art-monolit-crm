import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { toast } from "vue-sonner";
import axios from "axios";
import { ApiUrl } from "@/services/api";
import type { TableColumn } from "@/types/table";
import type {
  Arrival,
  ArrivalClearResponse,
  ArrivalCreateResponse,
  ArrivalDeleteResponse,
  ArrivalListQuery,
  ArrivalListResponse,
  ArrivalTransferResponse,
  ArrivalUpdateRequest,
  ArrivalUpdateResponse,
} from "@/types/api";
import { tr } from "@/i18n";

// Строка таблицы прихода: запись с бэка + пометки из UI
export type ArrivalRow = Arrival & { isChanged?: boolean; isCreated?: boolean };
// Поля окна StockItemDialog (q-input без .number): значения — строки, пустые не передаются
// расхождение с бэком: quantity/defective в модели — числа, а уходят строкой
type ArrivalForm = Partial<Record<keyof Arrival, string>>;

export const useArrival = defineStore("arrival", () => {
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
      name: "defective",
      label: tr("Брак"),
      align: "left",
      field: "defective",
      sortable: true,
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
      field: (row: ArrivalRow) => new Date(row.createdAt).getTime(),
      sortable: true,
      format: (val: number) => formatDate(val),
    },

    {
      name: "delete",
      label: tr("Действия"),
      align: "left",
      field: "delete",
      sortable: true,
    },
  ]);

  const rows = ref<ArrivalRow[]>([]);
  const hasUnsavedChanges = computed(() => {
    return rows.value.some(row => row.isCreated || row.isChanged);
  });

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

  async function clearTableArrival() {
    try {
      await axios.delete<ArrivalClearResponse>(`${ApiUrl}/arrival/clear`);

      toast.success(tr("Успешно очишена таблицы Материалы"));
    } catch (error) {
      console.error("ERROR", error);
    }
  }
  async function fetchMaterialsData(search?: string) {
    try {
      const params: ArrivalListQuery = {
        search: search,
      };
      const response = await axios.get<ArrivalListResponse>(`${ApiUrl}/arrival`, {
        params,
      });

      rows.value = response.data.arrival;
    } catch (error) {
      console.error("error", error);
    }
  }
  async function createItem(item: ArrivalForm) {
    try {
      const { data } = await axios.post<ArrivalCreateResponse>(`${ApiUrl}/arrival/create`, { arrivalData: { defective: 0, ...item } });
      rows.value.unshift(data.materials);

      toast.success(tr("Успешно cоздано!"));
      return true;
    } catch (error) {
      console.error("error", error);
      return false;
    }
  }
  async function handleUpdate(row: ArrivalRow) {
    try {
      await axios.put<ArrivalUpdateResponse>(`${ApiUrl}/arrival/update/${row.id}`, {
        arrivalData: row,
      } satisfies ArrivalUpdateRequest);
      row.isChanged = false;

      toast.success(tr("Успешно изменено!"));
    } catch (error) {
      console.error("Ошибка обновления строки:", error);
    }
  }
  async function handleDelete(row: ArrivalRow) {
    if (row.id && !row.isCreated) {
      try {
        await axios.delete<ArrivalDeleteResponse>(
          `${ApiUrl}/arrival/delete/${row.id}`
        );
        rows.value = rows.value.filter((r) => r !== row);

        toast.success(tr("Позиция {0} {1}X{2}X{3} удалена!", [row.name, row.length, row.width, row.thickness]));
      } catch (error) {
        console.error("Ошибка удаления:", error);
      }
    } else {
      rows.value = rows.value.filter((r) => r !== row);
    }
  }

  async function transferDataToWarehouse() {
    try {
      await axios.post<ArrivalTransferResponse>(`${ApiUrl}/arrival/transfer-to-warehouse`);
      rows.value = []; // бэк очищает приход вместе с переносом

      toast.success(tr("Успешно внесено в склад"));

    } catch (error) {
      console.error("ERROR", error);
    }
  }

  return {
    columns,
    rows,
    hasUnsavedChanges,
    formatDate,
    getCurrentDate,
    fetchMaterialsData,
    createItem,
    handleUpdate,
    handleDelete,
    transferDataToWarehouse,
    clearTableArrival,
  };
});
