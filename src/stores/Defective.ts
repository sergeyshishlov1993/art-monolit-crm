import { defineStore } from "pinia";
import { ref } from "vue";
import { useQuasar } from "quasar";
import axios from "axios";
import { ApiUrl } from "@/services/api";
import type { QTableColumn } from "quasar";
import type {
  Defective,
  DefectiveDeleteResponse,
  DefectiveListQuery,
  DefectiveListResponse,
  DefectiveUpdateQuantityResponse,
} from "@/types/api";

// Строка таблицы брака: запись с бэка + пометка правки из UI
export type DefectiveRow = Defective & { isChanged?: boolean };

export const useDefective = defineStore("defective", () => {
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
      field: (row: DefectiveRow) => new Date(row.createdAt).getTime(),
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

  const rows = ref<DefectiveRow[]>([]);

  function formatDate(dateString: string | number | Date) {
    const date = new Date(dateString);

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}.${month}.${year}`;
  }

  async function getDefectiveData(search?: string) {
    try {
      const params: DefectiveListQuery = {
        search: search,
      };
      const response = await axios.get<DefectiveListResponse>(`${ApiUrl}/defective`, {
        params,
      });

      rows.value = response.data.defective;
    } catch (error) {
      console.error("error", error);
    }
  }
  async function handleUpdateQuantity(row: DefectiveRow) {
    try {
      const response = await axios.put<DefectiveUpdateQuantityResponse>(
        `${ApiUrl}/defective/update-quantity/${row.id}`,
        {
          quantity: row.quantity,
        }
      );

      // Бэк не даёт взять в брак больше остатка — показываем фактическое значение.
      row.quantity = response.data.warehouseItem.defective;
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
  async function handleDelete(row: DefectiveRow) {
    const index = rows.value.findIndex((item) => item.id === row.id);

    if (index !== -1) {
      rows.value.splice(index, 1);
    }
    try {
      await axios.delete<DefectiveDeleteResponse>(
        `${ApiUrl}/defective/delete/${row.id}`
      );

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
  }

  return {
    columns,
    rows,
    formatDate,
    getDefectiveData,
    handleUpdateQuantity,
    handleDelete,
  };
});
