import { ref } from "vue";
import axios from "axios";
import { useRoute } from "vue-router";
import { ApiUrl } from "@/services/api";
import type { PreOrderFormItem } from "@/stores/PreOrders";
import type {
  PreOrder,
  PreOrderMaterial,
  PreOrderResponse,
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
  const isOrderCreated = ref(route.query.isCreated === "false");
  const isPublic = ref(route.query.isPublic === "true");
  const order = ref<PreOrderWithRelations | Record<string, never>>({});
  const selectedSource = ref("Магазин");
  const source = ["Google", "Facebook", "Instagram", "Рекомендация", "Магазин"];
  const accountNumber = ref(route.query.accountNumber);

  // с бэка totalPrice просчёта приходит строкой (getOrder)
  const finalPrice = ref<number | string | null>(0);

  function selectSource(select: string) {
    // баг: пишет в саму функцию, а не в selectedSource — рантайм не меняем
    (selectSource as typeof selectSource & { value?: string }).value = select;
  }

  async function getOrder() {
    const response = await axios.get<PreOrderResponse>(`${ApiUrl}/pre-orders/${route.query.id}`);

    order.value = response.data.order;

    const {
      address,
      comment,
      first_name,
      second_name,
      name,
      phone,
      totalPrice,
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
  }

  return {
    isOrderCreated,
    order,
    selectedSource,
    selectSource,
    source,
    accountNumber,
    dataTable,
    getOrder,
    finalPrice,
    isPublic,
  };
}
