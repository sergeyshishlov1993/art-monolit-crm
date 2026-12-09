import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { useQuasar } from "quasar";
import axios from "axios";
import { ApiUrl } from "@/services/api";
import type { QTableColumn } from "quasar";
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

// Строка таблицы прихода: запись с бэка + пометки из UI
export type ArrivalRow = Arrival & { isChanged?: boolean; isCreated?: boolean };
// Поля окна StockItemDialog (q-input без .number): значения — строки, пустые не передаются
// расхождение с бэком: quantity/defective в модели — числа, а уходят строкой
type ArrivalForm = Partial<Record<keyof Arrival, string>>;

export const useArrival = defineStore("arrival", () => {
  const $q = useQuasar();
  const columns = ref<QTableColumn[]>([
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
      name: "defective",
      label: "Брак",
      align: "left",
      field: "defective",
      sortable: true,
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
      field: (row: ArrivalRow) => new Date(row.createdAt).getTime(),
      sortable: true,
      format: (val: number) => formatDate(val),
    },

    {
      name: "delete",
      label: "Действия",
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

      $q.notify({
        message: "Успешно очишена таблицы Материалы",
        color: "positive",
        icon: "check_circle",
        position: "top-right",
        timeout: 2500,
      });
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

      $q.notify({
        message: "Успешно cоздано!",
        color: "positive",
        icon: "check_circle",
        position: "top-right",
        timeout: 2500,
      });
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

      $q.notify({
        message: "Успешно изменено!",
        color: "positive",
        icon: "check_circle",
        position: "top-right",
        timeout: 2500,
      });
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

        $q.notify({
          message: `Позиция ${row.name} ${row.length}X${row.width}X${row.thickness} удалена!`,
          color: "positive",
          icon: "check_circle",
          position: "top-right",
          timeout: 2500,
        });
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

      $q.notify({
        message: "Успешно внесено в склад",
        color: "positive",
        icon: "check_circle",
        position: "top-right",
        timeout: 2500,
      });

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
