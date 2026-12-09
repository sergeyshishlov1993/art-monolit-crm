import { ref } from "vue";
import { useRouter } from "vue-router";
import { usePreOrders } from "@/stores/PreOrders";
import { useOrders } from "@/stores/Orders";
import type { PreOrderWithRelations } from "@/types/api";

export function usePreOrderActions() {
  const router = useRouter();
  const store = usePreOrders();
  const storeOrders = useOrders();
  const isCreated = ref(false);
  const isProcessing = ref(false);

  const addItem = () => {
    router.push(
      `/order-estimation?id=id&accountNumber=${
        store.rows.length + 1
      }&isCreated=true`
    );
    isCreated.value = true;
  };

  const openOrder = (order: PreOrderWithRelations) => {
    router.push(
      `/order-estimation?id=${order.id}&accountNumber=${store.rows.length}&isCreated=${isCreated.value}&isPublic=${order.isDraft}`
    );
  };

  const moveItem = (item: PreOrderWithRelations) => {
    store.movingPreOrderToOrder(item);
    router.push(
      `/create?id=id&accountNumber=${
        storeOrders.rows.length + 1
      }&isCreated=true&isMoved=true&preOrderId=${item.id}`
    );
  };

  const removeItem = async (id: string) => {
    isProcessing.value = true;
    await store.deletePreOrder(id);
    isProcessing.value = false;
  };

  return {
    addItem,
    openOrder,
    moveItem,
    removeItem,
    isProcessing,
  };
}
