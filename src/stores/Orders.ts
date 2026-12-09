import { defineStore } from "pinia";
import { ref } from "vue";
import type { Ref } from "vue";
import { useQuasar } from "quasar";
import type { QTableColumn } from "quasar";

import axios from "axios";
import type { AxiosError } from "axios";
import { ApiUrl } from "@/services/api";
import type {
  Order,
  OrderChangeStatusResponse,
  OrderCreateResponse,
  OrderDead,
  OrderDeleteFromS3Query,
  OrderDeleteFromS3Response,
  OrderMaterialInput,
  OrderPhotoInput,
  OrderPhotoLink,
  OrderRemoveResponse,
  OrderResponse,
  OrderService,
  OrdersCalcResponse,
  OrdersListQuery,
  OrdersListResponse,
  OrderStatus,
  OrderStatusKey,
  OrderUpdateResponse,
  OrderWithRelations,
  OrderWork,
  PreOrderStatusResponse,
} from "@/types/api";

// Сумма в форме: число из калькулятора или строка с бэка
type Amount = number | string | null;

// Данные формы заказа (TableCreateOrder/useOrderManagement.saveOrder)
// расхождение с бэком: суммы в модели — строки, а уходят числа; currentData и dataTable в модели нет
type OrderFormData = Omit<Partial<Order>, "prepayment" | "pay" | "sale" | "totalPrice"> & {
  prepayment?: Amount;
  pay?: Amount;
  sale?: Amount;
  totalPrice?: Amount;
  currentData?: string;
  dataTable?: unknown;
};

// Строки таблиц формы заказа
// расхождение с бэком: price в модели — строка, а новая строка формы шлёт число 0; accountNumber в модели нет
type OrderFormRow<T> = Omit<T, "price"> & { price?: number | string | null; accountNumber?: number };
export type OrderFormDead = Partial<OrderDead> & { accountNumber?: number };
export type OrderFormMaterial = OrderFormRow<OrderMaterialInput>;
export type OrderFormService = OrderFormRow<Partial<OrderService>>;
export type OrderFormWork = OrderFormRow<Partial<OrderWork>>;

// Фото формы: новая загрузка (TabPhoto: key, isLoading) или фото заказа с бэка
// у фото с бэка fileKey; при загрузке заказа sortPhotos копирует его в key, который читает бэк при сохранении
export type OrderFormPhoto = (OrderPhotoInput & { isLoading?: boolean }) | OrderPhotoLink;
export type OrderFormPhotos = { carvings?: OrderFormPhoto[]; artistic?: OrderFormPhoto[] };

// Строка таблицы заказов с бэка + активные статусы
export type OrderListRow = OrderWithRelations & {
  activeStatuses: OrderStatusKey[];
  isDraft?: undefined; // расхождение с бэком: isDraft у заказов нет — он есть только у локального черновика
};
// Черновик из localStorage "orderDraft": dataTable формы + суммы (пишет useOrderManagement)
interface OrderDraft {
  id?: undefined; // id у черновика нет: в dataTable его не кладут
  isDraft: true;
  customer: Partial<Order>;
  rowsDead: OrderFormDead[];
  rowsMaterials: OrderFormMaterial[];
  rowsServices: OrderFormService[];
  rowsWorks: OrderFormWork[];
  rowsPhotos: OrderFormPhotos;
  createdAt: string;
  status: "new";
  totalPrice: Amount;
  finalPrice: Amount;
  sale: Amount;
  prepayment: Amount;
}
type OrderRow = OrderListRow | OrderDraft;

// Query GET /orders в том виде, как его собирает getOrders
type OrdersQueryParams = Omit<OrdersListQuery, "storeAddress" | "source"> & {
  storeAddress: string | null;
  source: string | null;
};

export const useOrders = defineStore("orders", () => {
  const $q = useQuasar();
  const columns: QTableColumn[] = [
    {
      name: "accountNumber",
      required: true,
      label: "Номер",
      align: "rigth" as "right", // опечатка в исходнике, значение не меняем
      field: "accountNumber",
      sortable: true,
    },
    {
      name: "order_number",
      required: true,
      label: "Номер заказа",
      align: "rigth" as "right", // опечатка в исходнике, значение не меняем
      field: "order_number",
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
      name: "prepayment",
      align: "left",
      label: "Предоплата",
      field: "prepayment",
    },
    { name: "pay", align: "left", label: "Остаток", field: "pay" },
    {
      name: "totalPrice",
      align: "left",
      label: "Общая сумма",
      field: "totalPrice",
    },

    {
      name: "status",
      label: "Статус",
      align: "center",
      field: "status",
    },

    {
      name: "source",
      label: "Источник",
      align: "left",
      field: "source",
    },

    {
      name: "storeAddress",
      label: "Магазин",
      align: "left",
      field: "storeAddress",
    },
    {
      name: "action",
      align: "left",
      label: "Удалить",
      field: "action",
    },
    {
      name: "date",
      label: "Дата",
      align: "left",
      field: (row: OrderRow) => new Date(row.createdAt).getTime(),
      sortable: true,
      format: (val: number) => formatDate(val),
    },
  ];

  const rows = ref<OrderRow[]>([]);
  const oneOrder = ref<Partial<OrderWithRelations>>({});

  const pagination = ref({
    page: 1,
    rowsPerPage: 10,
    rowsNumber: 0,
    sortBy: "createdAt",
    descending: true,
  });

  const totalOrders = ref(0);
  const totalSum = ref(0);

  async function createOrder(
    orderData: OrderFormData,
    deads: OrderFormDead[],
    materials: OrderFormMaterial[],
    services: OrderFormService[],
    works: OrderFormWork[],
    photo: OrderFormPhotos
  ) {
    const serializablePhoto: OrderFormPhotos = JSON.parse(JSON.stringify(photo));
    await axios.post<OrderCreateResponse>(`${ApiUrl}/orders/create`, {
      orderData: orderData,
      orderDeads: deads,
      orderMaterials: materials,
      orderServices: services,
      orderWorks: works,
      rowsPhotos: serializablePhoto,
    });

    $q.notify({
      message: "Заказ добавлен!",
      color: "positive",
      icon: "check_circle",
      position: "top-right",
      timeout: 2500,
    });
  }

  // у черновика id, name и isPublic нет — приходят undefined
  async function deleteOrder(
    id: string | undefined,
    name: string | null | undefined,
    isDraft: boolean | undefined,
    isPublic: boolean | null | undefined
  ) {
    try {
      if (isDraft || !isPublic) {
        rows.value = rows.value.filter((r) => r.id !== id);

        clearDraft();
      } else {
        await axios.delete<OrderRemoveResponse>(
          `${ApiUrl}/orders/remove-order/${id}`
        );

        rows.value = rows.value.filter((r) => r.id !== id);

        $q.notify({
          message: `Заказ ${name} удален`,
          color: "positive",
          icon: "check_circle",
          position: "top-right",
          timeout: 2500,
        });
      }
    } catch (error) {
      console.error(error);
    }
  }

  async function calculateOrders(
    startDate: string | null = null,
    endDate: string | null = null,
    storeAddress: string | null = null,
    source: string | null = null
  ) {
    const params = {
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      storeAddress: storeAddress,
      source: source,
    };

    try {
      const response = await axios.get<OrdersCalcResponse>(`${ApiUrl}/orders/calc-orders`, {
        params,
      });

      totalOrders.value = response.data.totalOrders;
      totalSum.value = response.data.totalSum;
    } catch (error) {
      // в catch — ошибка axios
      console.error("ERROR", (error as AxiosError).response?.data || (error as AxiosError).message);
    }
  }

  async function changeStatusOrder(id: string, statuses: OrderStatusKey[], name: string | null) {
    try {
      await axios.put<OrderChangeStatusResponse>(`${ApiUrl}/orders/change-status-order`, {
        orderId: id,
        statuses,
        name: name,
      });

      $q.notify({
        message: `Статусы для заказа ${name} изменены`,
        color: "positive",
        icon: "check_circle",
        timeout: 2500,
      });
    } catch (error) {
      console.error("ERROR", error);
    }
  }

  // Фильтры последнего запроса списка: перелистывание страниц идёт с ними же
  let lastFilters = {
    status: null as OrdersListQuery["status"] | null,
    startDate: null as string | null,
    endDate: null as string | null,
    search: null as string | null,
    storeAddress: null as string | null,
    source: null as string | null,
  };

  async function getOrders(
    status: OrdersListQuery["status"] | null = null,
    startDate: string | null = null,
    endDate: string | null = null,
    search: string | null = null,
    page: number | null = pagination.value.page,
    per_page: number | null = pagination.value.rowsPerPage,
    storeAddress: string | null = null,
    source: string | null = null
  ) {
    lastFilters = { status, startDate, endDate, search, storeAddress, source };
    try {
      const params: OrdersQueryParams = {
        status: status || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        search: search || undefined,
        page: page || 1,
        per_page: per_page || 10,
        storeAddress: storeAddress,
        source: source,
      };

      const response = await axios.get<OrdersListResponse>(`${ApiUrl}/orders`, {
        params,
      });

      rows.value = response.data.orders.map((order) => ({
        ...order,
        activeStatuses: getActiveStatuses(order.OrderStatuses[0] || {}),
      }));

      pagination.value.page = response.data.currentPage;
      pagination.value.rowsPerPage = response.data.perPage;
      pagination.value.rowsNumber = response.data.totalOrders;
    } catch (error) {
      console.error("❌ Ошибка при получении данных:", error);
    }
  }
  // Другая страница или размер страницы с текущими фильтрами (q-table @request)
  const getOrdersPage = (page: number, perPage: number) => {
    const f = lastFilters;
    return getOrders(f.status, f.startDate, f.endDate, f.search, page, perPage, f.storeAddress, f.source);
  };
  async function getOrdersById(orderId: string) {
    try {
      const order = await axios.get<OrderResponse>(`${ApiUrl}/orders/${orderId}`);

      oneOrder.value = await order.data.order;
    } catch (error) {
      console.error("Ошибка при получении данных:", error);
    } finally {
    }
  }
  // Ошибка уходит вызывающему — он покажет её и не уйдёт со страницы.
  const movePreOrderToOrder = (id: Ref<string>) => axios.put<PreOrderStatusResponse>(`${ApiUrl}/pre-orders/update-preorder-status/${id.value}`);
  async function updateOrder(
    id: string,
    order: OrderFormData,
    deads: OrderFormDead[],
    materials: OrderFormMaterial[],
    services: OrderFormService[],
    works: OrderFormWork[],
    photo: OrderFormPhotos
  ) {
    await axios.put<OrderUpdateResponse>(`${ApiUrl}/orders/update/${id}`, {
      orderData: order,
      orderDeads: deads,
      orderMaterials: materials,
      orderServices: services,
      orderWorks: works,
      rowsPhotos: photo,
    });

    $q.notify({
      message: `${order.name} успешно был обновлен!`,
      color: "positive",
      icon: "check_circle",
      position: "top-right",
      timeout: 2500,
    });
  }

  function formatDate(dateString: string | number | Date) {
    const date = new Date(dateString);

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}.${month}.${year}`;
  }
  function getActiveStatuses(statusObject: Partial<OrderStatus>) {
    const activeStatuses: OrderStatusKey[] = [];
    for (const [key, value] of Object.entries(statusObject)) {
      if (
        value === true &&
        key !== "id" &&
        key !== "parentId" &&
        key !== "createdAt" &&
        key !== "updatedAt"
      ) {
        activeStatuses.push(key as OrderStatusKey); // остальные true-поля OrderStatus — статусы
      }
    }
    return activeStatuses;
  }
  function getCurrentDate() {
    const date = new Date();

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}.${month}.${year}`;
  }

  const getSavedDraft = () => {
    const savedDraft = localStorage.getItem("orderDraft");

    if (!savedDraft) return null;

    const parsedDraft: OrderDraft = JSON.parse(savedDraft);

    const alreadyExists = rows.value.some(
      (order) => order.id === parsedDraft.id
    );
    if (alreadyExists) return parsedDraft;

    if (parsedDraft.isDraft) {
      rows.value.unshift(parsedDraft);
    }

    return parsedDraft;
  };

  const clearDraft = () => {
    localStorage.removeItem("orderDraft");
  };

  async function removeFromS3(fileKey: string) {
    try {
      await axios.delete<OrderDeleteFromS3Response>(`${ApiUrl}/orders/delete-from-s3`, { params: { fileKey } satisfies OrderDeleteFromS3Query });
    } catch (error) {
      console.error("Не удалось удалить файл из S3:", error);
    }
  }

  return {
    calculateOrders,
    columns,
    createOrder,
    changeStatusOrder,
    deleteOrder,
    rows,
    getOrders,
    getCurrentDate,
    getOrdersById,
    movePreOrderToOrder,
    updateOrder,
    removeFromS3,
    pagination,
    getOrdersPage,
    getSavedDraft,
    clearDraft,
    oneOrder,
    totalOrders,
    totalSum,
  };
});
