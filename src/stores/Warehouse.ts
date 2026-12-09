import { defineStore } from "pinia";
import { ref } from "vue";
import { useQuasar } from "quasar";
import axios from "axios";
import { ApiUrl } from "@/services/api";
import type { QTableColumn } from "quasar";
import type {
  Warehouse,
  WarehouseCreateResponse,
  WarehouseDeleteResponse,
  WarehouseListQuery,
  WarehouseListResponse,
  WarehouseUpdateRequest,
  WarehouseUpdateResponse,
} from "@/types/api";

// Строка таблицы склада: запись с бэка + пометка правки из UI
export type WarehouseRow = Warehouse & { isChanged?: boolean };
// Поля окна StockItemDialog (q-input без .number): значения — строки, пустые не передаются
// расхождение с бэком: earnings/quantity/defective в модели — числа, а уходят строкой
type WarehouseForm = Partial<Record<keyof Warehouse, string>>;

export const useWarehouse = defineStore("warehouse", () => {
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
      name: "earnings",
      label: "Заработок %",
      align: "left",
      field: "earnings",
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
      name: "defective",
      label: "Брак",
      align: "left",
      field: "defective",
      sortable: true,
    },

    {
      name: "createdAt",
      label: "Дата",
      align: "left",
      field: (row: WarehouseRow) => new Date(row.createdAt).getTime(),
      sortable: true,
      format: (val: number) => formatDate(val),
    },

    {
      name: "delete",
      label: "Действие",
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

      $q.notify({
        message: `Успешно добавлен в склад ${item.name} ${item.length}X${item.width}X${item.thickness}!`,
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
  async function handleUpdate(row: WarehouseRow) {
    try {
      const { data } = await axios.put<WarehouseUpdateResponse>(`${ApiUrl}/warehouse/update/${row.id}`, {
        item: row,
      } satisfies WarehouseUpdateRequest);

      // Брак меняет остаток на сервере — берём актуальные значения, иначе следующее сохранение запишет старое количество.
      Object.assign(row, data.item, { isChanged: false });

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
  async function handleDelete(row: WarehouseRow) {
    try {
      await axios.delete<WarehouseDeleteResponse>(`${ApiUrl}/warehouse/delete/${row.id}`);
      rows.value = rows.value.filter((item) => item.id !== row.id);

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
