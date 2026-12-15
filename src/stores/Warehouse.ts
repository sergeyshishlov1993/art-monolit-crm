import { defineStore } from "pinia";
import { ref } from "vue";
import { toast } from "vue-sonner";
import axios from "axios";
import { ApiUrl } from "@/services/api";
import type { TableColumn } from "@/types/table";
import type {
  Warehouse,
  WarehouseCreateResponse,
  WarehouseDeleteResponse,
  WarehouseListQuery,
  WarehouseListResponse,
  WarehouseUpdateRequest,
  WarehouseUpdateResponse,
} from "@/types/api";
import { tr } from "@/i18n";

// Строка таблицы склада: запись с бэка + пометка правки из UI
export type WarehouseRow = Warehouse & { isChanged?: boolean };
// Поля окна StockItemDialog (q-input без .number): значения — строки, пустые не передаются
// расхождение с бэком: earnings/quantity/defective в модели — числа, а уходят строкой
type WarehouseForm = Partial<Record<keyof Warehouse, string>>;

export const useWarehouse = defineStore("warehouse", () => {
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
      name: "earnings",
      label: tr("Заработок %"),
      align: "left",
      field: "earnings",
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
      name: "defective",
      label: tr("Брак"),
      align: "left",
      field: "defective",
      sortable: true,
    },

    {
      name: "createdAt",
      label: tr("Дата"),
      align: "left",
      field: (row: WarehouseRow) => new Date(row.createdAt).getTime(),
      sortable: true,
      format: (val: number) => formatDate(val),
    },

    {
      name: "delete",
      label: tr("Действие"),
      align: "left",
      field: "delete",
      sortable: true,
    },
  ]);

  const rows = ref<WarehouseRow[]>([]);

  function formatDate(dateString: string | number | Date) {
    const date = new Date(dateString);

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}.${month}.${year}`;
  }

  async function createItem(item: WarehouseForm) {
    try {
      const { data } = await axios.post<WarehouseCreateResponse>(`${ApiUrl}/warehouse/create`, { item: { defective: 0, ...item } });
      rows.value.unshift(data.item);

      toast.success(tr("Успешно добавлен в склад {0} {1}X{2}X{3}!", [item.name, item.length, item.width, item.thickness]));
      return true;
    } catch (error) {
      console.error("error", error);
      return false;
    }
  }
  async function handleUpdate(row: WarehouseRow) {
    try {
      const { data } = await axios.put<WarehouseUpdateResponse>(`${ApiUrl}/warehouse/update/${row.id}`, {
        item: row,
      } satisfies WarehouseUpdateRequest);

      // Брак меняет остаток на сервере — берём актуальные значения, иначе следующее сохранение запишет старое количество.
      Object.assign(row, data.item, { isChanged: false });

      toast.success(tr("Успешно изменено!"));
    } catch (error) {
      console.error("Ошибка обновления строки:", error);
    }
  }
  async function handleDelete(row: WarehouseRow) {
    try {
      await axios.delete<WarehouseDeleteResponse>(`${ApiUrl}/warehouse/delete/${row.id}`);
      rows.value = rows.value.filter((item) => item.id !== row.id);

      toast.success(tr("Позиция {0} {1}X{2}X{3} удалена!", [row.name, row.length, row.width, row.thickness]));
    } catch (error) {
      console.error("Ошибка удаления:", error);
    }
  }
  async function getWarehouseData(search?: string) {
    try {
      const params: WarehouseListQuery = {
        search: search,
      };
      const response = await axios.get<WarehouseListResponse>(`${ApiUrl}/warehouse`, {
        params,
      });

      rows.value = response.data.warehouse;
    } catch (error) {
      console.error("error", error);
    }
  }

  return {
    columns,
    rows,
    getWarehouseData,
    formatDate,
    createItem,
    handleUpdate,
    handleDelete,
  };
});
