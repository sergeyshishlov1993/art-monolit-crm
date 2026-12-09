import { ref } from "vue";
import type { ComputedRef, Ref } from "vue";
import { useRouter, useRoute } from "vue-router";
import { usePreOrders } from "@/stores/PreOrders";
import type { useUserStore } from "@/stores/User";
import type { CreatePreOrderDataTable } from "./useOrderData";

export function useOrderActions(
  dataTable: CreatePreOrderDataTable,
  userStore: ReturnType<typeof useUserStore>,
  selectedSource: Ref<string>,
  totalPrice: Ref<number>,
  isOrderCreated: Ref<boolean>,
  isValid: ComputedRef<boolean>,
  isPublic: Ref<boolean>
) {
  const isProcessing = ref(false);
  const router = useRouter();
  const route = useRoute();
  const storePreOrder = usePreOrders();

  async function saveOrder() {
    isProcessing.value = true;

    if (!isValid.value) {
      isProcessing.value = false;
      console.warn("❌ Валидация не пройдена!");
      return;
    }

    const order = {
      id: crypto.randomUUID(),
      ...dataTable.customer,
      isDraft: true,
      isPublic: false,
      storeAddress: userStore.user!.address, // user есть после входа
      source: selectedSource.value,
      totalPrice: totalPrice.value,
      currentData: storePreOrder.getCurrentDate(),

      dataTable: {
        rowsMaterials: dataTable.rowsMaterials,
        rowsServices: dataTable.rowsServices,
        rowsWorks: dataTable.rowsWorks,
      },
    };

    try {
      isProcessing.value = true;
      if (!isOrderCreated.value || !isPublic.value) {
        await storePreOrder.createPreOrder(
          order,
          dataTable.rowsMaterials,
          dataTable.rowsServices,
          dataTable.rowsWorks
        );
      } else {
        await storePreOrder.updatePreOrder(
          route.query.id as string, // id в URL — одна строка
          order,
          order.dataTable.rowsMaterials,
          order.dataTable.rowsServices,
          order.dataTable.rowsWorks
        );
      }

      isOrderCreated.value = false;
      router.push("/calculate");
    } catch (error) {
      console.error("Помилка при збереженні замовлення:", error);
    } finally {
      isProcessing.value = false;
    }
  }

  return {
    isProcessing,
    saveOrder,
  };
}
