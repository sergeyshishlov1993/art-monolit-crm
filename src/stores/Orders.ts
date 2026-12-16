import { defineStore } from "pinia";
import { ref } from "vue";
import { toast } from "vue-sonner";
import type { TableColumn } from "@/types/table";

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
  OrdersCalcQuery,
  OrdersCalcResponse,
  OrdersListQuery,
  OrdersListResponse,
  OrderStatus,
  OrderStatusKey,
  OrderUpdateResponse,
  OrderWithRelations,
  PaymentMethod,
  PaymentState,
  OrderWork,
} from "@/types/api";
import { tr, trData } from "@/i18n";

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
export type OrderFormPhotos = { carvings?: OrderFormPhoto[]; artistic?: OrderFormPhoto[]; mockups?: OrderFormPhoto[]; installed?: OrderFormPhoto[] };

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
  preOrderId?: string | null;
  source?: string | null;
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

export const useOrders = defineStore("orders", () => {
  const columns: TableColumn[] = [
    {
      name: "accountNumber",
      required: true,
      label: tr("Номер"),
      align: "rigth" as "right", // опечатка в исходнике, значение не меняем
      field: "accountNumber",
      sortable: true,
    },
    {
      name: "order_number",
      required: true,
      label: tr("Номер заказа"),
      align: "rigth" as "right", // опечатка в исходнике, значение не меняем
      field: "order_number",
      sortable: true,
    },
    {
      name: "first_name",
      align: "left",
      label: tr("Имя"),
      field: "first_name",
      sortable: true,
    },
    {
      name: "second_name",
      align: "left",
      label: tr("Фамилия"),
      field: "second_name",
      sortable: true,
    },
    { name: "phone", align: "left", label: tr("Телефон"), field: "phone" },
    { name: "name", align: "left", label: tr("Названия Заказа"), field: "name" },
    {
      name: "prepayment",
      align: "left",
      label: tr("Предоплата"),
      field: "prepayment",
    },
    { name: "pay", align: "left", label: tr("Остаток"), field: "pay" },
    {
      name: "totalPrice",
      align: "left",
      label: tr("Общая сумма"),
      field: "totalPrice",
    },

    {
      name: "status",
      label: tr("Статус"),
      align: "center",
      field: "status",
    },

    {
      name: "source",
      label: tr("Источник"),
      align: "left",
      field: "source",
    },

    {
      name: "storeAddress",
      label: tr("Магазин"),
      align: "left",
      field: "storeAddress",
    },
    {
      name: "action",
      align: "left",
      label: tr("Удалить"),
      field: "action",
    },
    {
      name: "date",
      label: tr("Дата"),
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
    photo: OrderFormPhotos,
    preOrderId?: string
  ) {
    const serializablePhoto: OrderFormPhotos = JSON.parse(JSON.stringify(photo));
    await axios.post<OrderCreateResponse>(`${ApiUrl}/orders/create`, {
      orderData: orderData,
      orderDeads: deads,
      orderMaterials: materials,
      orderServices: services,
      orderWorks: works,
      rowsPhotos: serializablePhoto,
      preOrderId,
    });

    toast.success(tr("Заказ добавлен!"));
  }

  function deleteDraft() {
    clearDraft();
    rows.value = rows.value.filter((row) => !row.isDraft);
  }

  // Запросы без тостов и перезапроса списка — для действий над несколькими заказами
  const putArchived = async (id: string, archived: boolean) =>
    (await axios.put<OrderRemoveResponse>(`${ApiUrl}/orders/${archived ? "archive" : "restore"}/${id}`)).data;
  const putStatuses = (id: string, statuses: OrderStatusKey[], name: string | null) =>
    axios.put<OrderChangeStatusResponse>(`${ApiUrl}/orders/change-status-order`, { orderId: id, statuses, name });

  // Та же страница списка; если она опустела — последняя
  async function reloadPage() {
    const { page, rowsPerPage } = pagination.value;
    await getOrdersPage(page, rowsPerPage);
    const lastPage = Math.max(1, Math.ceil(pagination.value.rowsNumber / rowsPerPage));
    if (page > lastPage && page === pagination.value.page) {
      await getOrdersPage(lastPage, rowsPerPage);
    }
  }

  async function setOrderArchived(id: string, archived: boolean) {
    try {
      const data = await putArchived(id, archived);
      await reloadPage();
      toast.success(data.message);
    } catch (error) {
      console.error(error);
    }
  }

  let latestTotalsRequest = 0;
  async function calculateOrders(params: OrdersCalcQuery) {
    const request = ++latestTotalsRequest;
    try {
      const response = await axios.get<OrdersCalcResponse>(`${ApiUrl}/orders/calc-orders`, {
        params,
      });
      if (request !== latestTotalsRequest) return;
      totalOrders.value = response.data.totalOrders;
      totalSum.value = response.data.totalSum;
    } catch (error) {
      // в catch — ошибка axios
      console.error("ERROR", (error as AxiosError).response?.data || (error as AxiosError).message);
    }
  }

  async function changeStatusOrder(id: string, statuses: OrderStatusKey[], name: string | null) {
    try {
      await putStatuses(id, statuses, name);

      toast.success(tr("Статусы для заказа {0} изменены", [name]));
      return true;
    } catch (error) {
      console.error("ERROR", error);
      toast.error(trData((error as AxiosError<{ message?: string }>).response?.data?.message) || tr("Статус не изменён"));
      return false;
    }
  }

  // Фильтры последнего запроса списка: перелистывание страниц идёт с ними же
  let lastFilters: OrdersCalcQuery = {};
  let latestListRequest = 0;
  const toListRow = (order: OrderWithRelations): OrderListRow => ({
    ...order,
    activeStatuses: getActiveStatuses(order.OrderStatuses[0] || {}, order.status),
  });
  // Строка списка, которой нет на текущей странице
  const fetchListRow = async (id: string) => toListRow((await axios.get<OrderResponse>(`${ApiUrl}/orders/${id}`)).data.order);

  async function getOrders({ page = 1, per_page = pagination.value.rowsPerPage, ...filters }: OrdersListQuery = {}) {
    lastFilters = filters;
    const request = ++latestListRequest;
    try {
      const response = await axios.get<OrdersListResponse>(`${ApiUrl}/orders`, {
        params: { ...filters, page, per_page },
      });
      if (request !== latestListRequest) return;

      rows.value = response.data.orders.map(toListRow);

      pagination.value.page = response.data.currentPage;
      pagination.value.rowsPerPage = response.data.perPage;
      pagination.value.rowsNumber = response.data.totalOrders;
      if (page === 1 && !filters.archived && !filters.status && !filters.search && !filters.source && !filters.startDate) getSavedDraft();
    } catch (error) {
      console.error("❌ Ошибка при получении данных:", error);
    }
  }
  const getOrdersPage = (page: number, perPage: number) => getOrders({ ...lastFilters, page, per_page: perPage });
  // Оплаты — отдельно от сохранения формы; ответ — новые оплачено/остаток/«Оплачен полностью».
  const addPayment = async (id: string, body: { amount: number; method: PaymentMethod | null; paidAt: string }) =>
    (await axios.post<PaymentState>(`${ApiUrl}/orders/${id}/payments`, body)).data;
  const deletePayment = async (id: string, paymentId: string) =>
    (await axios.delete<PaymentState>(`${ApiUrl}/orders/${id}/payments/${paymentId}`)).data;
  // Ссылка для клиента (токен создаётся один раз)
  const getPublicLink = async (id: string) =>
    `${location.origin}/status/${(await axios.post<{ token: string }>(`${ApiUrl}/orders/${id}/public-link`)).data.token}`;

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

    toast.success(tr("{0} успешно был обновлен!", [order.name]));
  }

  function formatDate(dateString: string | number | Date) {
    const date = new Date(dateString);

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}.${month}.${year}`;
  }
  function getActiveStatuses(statusObject: Partial<OrderStatus>, mainStatus: string | null) {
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
    // При изменении отметок API считает последнюю главным статусом.
    const mainIndex = activeStatuses.findIndex((status) => status === mainStatus);
    if (mainIndex >= 0) activeStatuses.push(...activeStatuses.splice(mainIndex, 1));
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
    putArchived,
    putStatuses,
    reloadPage,
    fetchListRow,
    deleteDraft,
    setOrderArchived,
    rows,
    getOrders,
    getCurrentDate,
    getOrdersById,
    addPayment,
    deletePayment,
    getPublicLink,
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
