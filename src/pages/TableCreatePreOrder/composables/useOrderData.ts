import { ref } from "vue";
import { useRoute } from "vue-router";
import { usePreOrders } from "@/stores/PreOrders";
import type { PreOrderFormItem } from "@/stores/PreOrders";
import type {
  PreOrder,
  PreOrderMaterial,
  PreOrderService,
  PreOrderWithRelations,
  PreOrderWork,
} from "@/types/api";

// dataTable формы просчёта (reactive из index.vue)
export interface CreatePreOrderDataTable {
  // расхождение с бэком: index.vue кладёт status: "new", а колонки status у просчёта нет
  customer: Partial<PreOrder> & { status?: string };
  rowsMaterials: PreOrderFormItem<PreOrderMaterial>[];
  rowsServices: PreOrderFormItem<PreOrderService>[];
  rowsWorks: PreOrderFormItem<PreOrderWork>[];
}

export function useOrderData(dataTable: CreatePreOrderDataTable, totalPrice?: unknown) {
  const route = useRoute();
  const store = usePreOrders();
  const isOrderCreated = ref(route.query.isCreated === "false");
  const order = ref<PreOrderWithRelations | Record<string, never>>({});
  const selectedSource = ref("Магазин");
  const source = ["Google", "Facebook", "Instagram", "Рекомендация", "Магазин", "Сайт"];
  const accountNumber = ref(route.query.accountNumber);

  // с бэка totalPrice просчёта приходит строкой (getOrder)
  const finalPrice = ref<number | string | null>(0);

  async function getOrder() {
    order.value = await store.fetchPreOrder(route.query.id as string);

    const {
      address,
      comment,
      first_name,
      second_name,
      name,
      phone,
      totalPrice,
      source: savedSource,
    } = order.value;

    dataTable.customer = {
      address,
      comment,
      first_name,
      second_name,
      name,
      phone,
    };
    dataTable.rowsMaterials = order.value.PreOrderMaterials;
    dataTable.rowsServices = order.value.PreOrderServices;
    dataTable.rowsWorks = order.value.PreOrderWorks;

    finalPrice.value = totalPrice;
    if (savedSource) selectedSource.value = savedSource;
  }

  return {
    isOrderCreated,
    order,
    selectedSource,
    source,
    accountNumber,
    dataTable,
    getOrder,
    finalPrice,
  };
}
