import { defineStore } from "pinia";
import { ref } from "vue";
import { toast } from "vue-sonner";
import axios from "axios";
import { ApiUrl } from "@/services/api";
import type { TableColumn } from "@/types/table";
import type {
  Defective,
  DefectiveDeleteResponse,
  DefectiveListQuery,
  DefectiveListResponse,
  DefectiveUpdateQuantityResponse,
} from "@/types/api";
import { tr } from "@/i18n";

// Строка таблицы брака: запись с бэка + пометка правки из UI
export type DefectiveRow = Defective & { isChanged?: boolean };

export const useDefective = defineStore("defective", () => {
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
      field: (row: DefectiveRow) => new Date(row.createdAt).getTime(),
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
      // Ноль — бэк удалил запись
      if (!row.quantity) rows.value = rows.value.filter((item) => item.id !== row.id);

      toast.success(tr("Успешно изменено!"));
    } catch (error) {
      console.error("Ошибка обновления строки:", error);
    }
  }
  async function handleDelete(row: DefectiveRow) {
    try {
      await axios.delete<DefectiveDeleteResponse>(
        `${ApiUrl}/defective/delete/${row.id}`
      );
      rows.value = rows.value.filter((item) => item.id !== row.id);

      toast.success(tr("Позиция {0} {1}X{2}X{3} удалена!", [row.name, row.length, row.width, row.thickness]));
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
