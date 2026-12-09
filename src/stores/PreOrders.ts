import { defineStore } from "pinia";
import { ref } from "vue";
import { useQuasar } from "quasar";

import axios from "axios";
import { ApiUrl } from "@/services/api";
import type { QTableColumn } from "quasar";
import type {
  PreOrder,
  PreOrderCreateResponse,
  PreOrderItemInput,
  PreOrderMaterial,
  PreOrderRemoveResponse,
  PreOrderService,
  PreOrdersListQuery,
  PreOrdersListResponse,
  PreOrderUpdateResponse,
  PreOrderWithRelations,
  PreOrderWork,
} from "@/types/api";

// Данные формы просчёта (TableCreatePreOrder/useOrderActions)
// расхождение с бэком: totalPrice в модели — строка, а уходит число; status, currentData и dataTable в модели нет
type PreOrderFormData = Omit<Partial<PreOrder>, "totalPrice"> & {
  totalPrice?: number | string | null;
  status?: string;
  currentData?: string;
  dataTable?: unknown;
};
// Позиция просчёта из таблицы формы
// расхождение с бэком: price в модели — строка, а новая строка формы шлёт число 0; accountNumber в модели нет
export type PreOrderFormItem<T> = Omit<PreOrderItemInput<T>, "price"> & {
  price?: number | string | null;
  accountNumber?: number;
};

export const usePreOrders = defineStore("preOrders", () => {
  const $q = useQuasar();
  const columns: QTableColumn[] = [
    {
      name: "accountNumber",
      required: true,
      label: "Номер Заказа",
      align: "rigth" as "right", // опечатка в исходнике, значение не меняем
      field: "accountNumber",
      sortable: true,
    },
    {
      name: "first_name",
      align: "left",
      label: "Имя",
      field: "first_name",
      sortable: true,
    },
    {
      name: "second_name",
      align: "left",
      label: "Фамилия",
      field: "second_name",
      sortable: true,
    },
    { name: "phone", align: "left", label: "Телефон", field: "phone" },
    { name: "name", align: "left", label: "Названия Заказа", field: "name" },

    {
      name: "totalPrice",
      align: "left",
      label: "Общая сумма",
      field: "totalPrice",
    },

    {
      name: "source",
      label: "Источник",
      align: "left",
      field: "source",
    },

    {
      name: "store",
      label: "Магазин",
      align: "left",
      field: "store",
    },

    {
      name: "move",
      align: "center",
      label: "Переместить",
      field: "move",
    },

    {
      name: "isDraft",
      label: "Статус расчёта",
      align: "center",
      field: "isDraft",
    },

    {
      name: "action",
      align: "center",
      label: "Удалить",
      field: "action",
    },
    {
      name: "date",
      label: "Дата",
      align: "left",
      field: (row: PreOrderWithRelations) => new Date(row.createdAt).getTime(),
      sortable: true,
      format: (val: number) => formatDate(val),
    },
  ];
  const movedPreOrders = ref<Partial<PreOrderWithRelations>>({});
  const rows = ref<PreOrderWithRelations[]>([]);
  const onePreOrder = ref<Partial<PreOrderWithRelations>>({});

  const pagination = ref({
    page: 1,
    rowsPerPage: 10,
    rowsNumber: 0,
    sortBy: "createdAt",
    descending: true,
  });

  function formatDate(dateString: string | number | Date) {
    const date = new Date(dateString);

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}.${month}.${year}`;
  }
  function getCurrentDate() {
    const date = new Date();

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}.${month}.${year}`;
  }
  function movingPreOrderToOrder(preOrder: PreOrderWithRelations) {
    movedPreOrders.value = preOrder;
  }

  async function createPreOrder(
    order: PreOrderFormData,
    materials: PreOrderFormItem<PreOrderMaterial>[],
    services: PreOrderFormItem<PreOrderService>[],
    works: PreOrderFormItem<PreOrderWork>[]
  ) {
    await axios.post<PreOrderCreateResponse>(`${ApiUrl}/pre-orders/create-preorder`, {
      preOrderData: order,
      preOrderMaterials: materials,
      preOrderServices: services,
      preOrderWorks: works,
    });

    $q.notify({
      message: `Просчет ${order.name} добавлен`,
      color: "positive",
      icon: "check_circle",
      position: "top-right",
      timeout: 2500,
    });
  }
  async function deletePreOrder(id: string) {
    try {
      await axios.delete<PreOrderRemoveResponse>(
        `${ApiUrl}/pre-orders/remove-order/${id}`
      );

      rows.value = rows.value.filter((el) => el.id !== id);

      $q.notify({
        message: "Удалено!",
        color: "positive",
        icon: "check_circle",
        position: "top-right",
        timeout: 2500,
      });
    } catch (error) {
      console.error(error);
    }
  }

  async function getPreOrders(
    status: PreOrdersListQuery["status"] | null = null,
    startDate: string | null = null,
    endDate: string | null = null,
    search: string | null = null,
    page: number | null = pagination.value.page,
    per_page: number | null = pagination.value.rowsPerPage,
    storeAddress: string | null = null
  ) {
    try {
      const params: PreOrdersListQuery = {
        status: status || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        search: search || undefined,
        page: page || 1,
        per_page: per_page || 10,
        storeAddress: storeAddress || undefined,
      };

      const response = await axios.get<PreOrdersListResponse>(`${ApiUrl}/pre-orders`, {
        params,
      });

      rows.value = response.data.orders;

      pagination.value.page = response.data.currentPage;
      pagination.value.rowsPerPage = response.data.perPage;
      pagination.value.rowsNumber = response.data.totalOrders;
    } catch (error) {
      console.error("❌ Ошибка при получении предзаказов:", error);
    }
  }
  async function updatePreOrder(
    id: string,
    order: PreOrderFormData,
    materials: PreOrderFormItem<PreOrderMaterial>[],
    services: PreOrderFormItem<PreOrderService>[],
    works: PreOrderFormItem<PreOrderWork>[]
  ) {
    await axios.put<PreOrderUpdateResponse>(
      `${ApiUrl}/pre-orders/update-preorder/${id}`,
      {
        preOrderData: order,
        preOrderMaterials: materials,
        preOrderServices: services,
        preOrderWorks: works,
      }
    );

    $q.notify({
      message: "Просчет обновлен!",
      color: "positive",
      icon: "check_circle",
      position: "top-right",
      timeout: 2500,
    });
  }

  return {
    columns,
    createPreOrder,
    deletePreOrder,
    updatePreOrder,
    rows,
    getPreOrders,
    getCurrentDate,
    movedPreOrders,
    movingPreOrderToOrder,
    pagination,
    onePreOrder,
  };
});
