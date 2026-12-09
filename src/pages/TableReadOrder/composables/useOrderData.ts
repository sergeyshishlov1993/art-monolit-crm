import { onMounted } from "vue";
import { useRoute } from "vue-router";
import { useOrders } from "@/stores/Orders";
import type {
  OrderFormDead,
  OrderFormMaterial,
  OrderFormPhoto,
  OrderFormService,
  OrderFormWork,
} from "@/stores/Orders";
import { useOrderHelpers } from "./useOrderHelpers";

// Заказчик для TabCustomer (собирает sortDataOrder)
export type ReadOrderCustomer = {
  id?: string;
  firstName?: string | null;
  secondName?: string | null;
  phone?: string | null;
  address?: string | null;
  comment?: string | null;
  createdAt: Date;
};
// dataTable страницы просмотра: заглушки из index.vue, после загрузки — связи заказа (oneOrder — Partial, отсюда undefined)
export interface ReadOrderDataTable {
  rowsCustomer: ReadOrderCustomer | Record<string, unknown>[];
  rowsDead: OrderFormDead[] | undefined;
  rowsMaterials: OrderFormMaterial[] | undefined;
  rowsServices: OrderFormService[] | undefined;
  rowsWorks: OrderFormWork[] | undefined;
  // ключ — type фото с бэка
  rowsPhotos: Record<string, OrderFormPhoto[]>;
}

export function useOrderData(dataTable: ReadOrderDataTable) {
  const route = useRoute();
  const store = useOrders();
  const { sortDataOrder } = useOrderHelpers();

  onMounted(async () => {
    await store.getOrdersById(route.query.id as string); // id в URL — одна строка

    sortDataOrder(store, dataTable);
  });

  return {
    store,
    dataTable,
  };
}
