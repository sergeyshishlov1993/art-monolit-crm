import { defineStore } from "pinia";
import type { SiteProduct } from "@/utils/mockup";
import { ref } from "vue";
import { toast } from "vue-sonner";

import axios from "axios";
import { ApiUrl } from "@/services/api";
import type { TableColumn } from "@/types/table";
import type {
  PreOrder,
  PreOrderCreateResponse,
  PreOrderItemInput,
  PreOrderMaterial,
  PreOrderRemoveResponse,
  PreOrderResponse,
  PreOrderService,
  PreOrdersListQuery,
  PreOrdersListResponse,
  PreOrderUpdateResponse,
  PreOrderWithRelations,
  PreOrderWork,
} from "@/types/api";
import { tr } from "@/i18n";

// Данные формы просчёта (TableCreatePreOrder/useOrderActions)
// расхождение с бэком: totalPrice в модели — строка, а уходит число; status, currentData и dataTable в модели нет
type PreOrderFormData = Omit<Partial<PreOrder>, "totalPrice"> & {
  totalPrice?: number | string | null;
  status?: string;
  currentData?: string;
  dataTable?: unknown;
  siteLeadId?: string;
  product?: SiteProduct | null; // выбранный памятник: с сайта или загруженный
};

export interface SiteLeadForPreOrder {
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  comment: string | null;
  productTitle: string | null;
  productUrl: string | null;
  city?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  utmContent?: string | null;
  entryPath?: string | null;
  product?: SiteProduct | null; // товар с сайта — сразу в конструктор макета
}

export type SiteLeadAttribution = Pick<SiteLeadForPreOrder, "city" | "utmSource" | "utmMedium" | "utmCampaign" | "utmContent" | "entryPath" | "product">;

export interface SiteLeadPreOrderResponse {
  preOrderId: string | null;
  lead: SiteLeadForPreOrder | null;
}
// Позиция просчёта из таблицы формы
// расхождение с бэком: price в модели — строка, а новая строка формы шлёт число 0; accountNumber в модели нет
export type PreOrderFormItem<T> = Omit<PreOrderItemInput<T>, "price"> & {
  price?: number | string | null;
  accountNumber?: number;
};

export const usePreOrders = defineStore("preOrders", () => {
  const columns: TableColumn[] = [
    {
      name: "accountNumber",
      required: true,
      label: tr("Номер Заказа"),
      align: "rigth" as "right", // опечатка в исходнике, значение не меняем
      field: "accountNumber",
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
      name: "totalPrice",
      align: "left",
      label: tr("Общая сумма"),
      field: "totalPrice",
    },

    {
      name: "source",
      label: tr("Источник"),
      align: "left",
      field: "source",
    },

    {
      name: "store",
      label: tr("Магазин"),
      align: "left",
      field: "store",
    },

    {
      name: "move",
      align: "center",
      label: tr("Переместить"),
      field: "move",
    },

    {
      name: "isDraft",
      label: tr("Статус расчёта"),
      align: "center",
      field: "isDraft",
    },

    {
      name: "action",
      align: "center",
      label: tr("Удалить"),
      field: "action",
    },
    {
      name: "date",
      label: tr("Дата"),
      align: "left",
      field: (row: PreOrderWithRelations) => new Date(row.createdAt).getTime(),
      sortable: true,
      format: (val: number) => formatDate(val),
    },
  ];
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
  async function fetchPreOrder(id: string) {
    const { data } = await axios.get<PreOrderResponse>(`${ApiUrl}/pre-orders/${id}`);
    return data.order;
  }

  async function fetchSiteLead(id: string) {
    const { data } = await axios.get<SiteLeadPreOrderResponse>(`${ApiUrl}/pre-orders/site-lead/${id}`);
    return data;
  }

  async function createPreOrder(
    order: PreOrderFormData,
    materials: PreOrderFormItem<PreOrderMaterial>[],
    services: PreOrderFormItem<PreOrderService>[],
    works: PreOrderFormItem<PreOrderWork>[]
  ) {
    const { data } = await axios.post<PreOrderCreateResponse>(`${ApiUrl}/pre-orders/create-preorder`, {
      preOrderData: order,
      preOrderMaterials: materials,
      preOrderServices: services,
      preOrderWorks: works,
    });

    toast.success(tr("Просчет {0} добавлен", [order.name]));
    return data.preOrder;
  }
  async function removePreOrder(id: string) {
    await axios.delete<PreOrderRemoveResponse>(`${ApiUrl}/pre-orders/remove-order/${id}`);
    rows.value = rows.value.filter((el) => el.id !== id);
  }
  async function deletePreOrder(id: string) {
    try {
      await removePreOrder(id);

      toast.success(tr("Удалено!"));
    } catch (error) {
      console.error(error);
    }
  }

  // Запрос последнего списка — чтобы листать и обновлять страницы с теми же фильтрами
  let lastQuery: PreOrdersListQuery = {};
  const getPage = (page: number, perPage = lastQuery.per_page) => {
    const { status, startDate, endDate, search, storeAddress } = lastQuery;
    return getPreOrders(status, startDate, endDate, search, page, perPage, storeAddress);
  };
  async function reloadPage() {
    await getPage(pagination.value.page);
    const lastPage = Math.max(1, Math.ceil(pagination.value.rowsNumber / pagination.value.rowsPerPage));
    if (pagination.value.page > lastPage) await getPage(lastPage);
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
      lastQuery = params;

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

    toast.success(tr("Просчет обновлен!"));
  }

  return {
    columns,
    createPreOrder,
    deletePreOrder,
    removePreOrder,
    reloadPage,
    getPage,
    updatePreOrder,
    rows,
    getPreOrders,
    getCurrentDate,
    fetchPreOrder,
    fetchSiteLead,
    pagination,
    onePreOrder,
  };
});
