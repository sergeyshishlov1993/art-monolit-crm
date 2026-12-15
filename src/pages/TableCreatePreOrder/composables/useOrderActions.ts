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
  isValid: ComputedRef<boolean>
) {
  const isProcessing = ref(false);
  const router = useRouter();
  const route = useRoute();
  const storePreOrder = usePreOrders();

  // openConstructor: после сохранения сразу собрать предварительный макет.
  async function saveOrder(opts: { openConstructor?: boolean } = {}) {
    isProcessing.value = true;

    if (!isValid.value) {
      isProcessing.value = false;
      console.warn("❌ Валидация не пройдена!");
      return;
    }

    const order = {
      ...dataTable.customer,
      storeAddress: userStore.user!.address, // user есть после входа
      source: selectedSource.value,
      ...(typeof route.query.siteLeadId === "string" ? { siteLeadId: route.query.siteLeadId } : {}),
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
      if (!isOrderCreated.value) {
        const saved = await storePreOrder.createPreOrder(
          { id: crypto.randomUUID(), ...order, isDraft: true, isPublic: false },
          dataTable.rowsMaterials,
          dataTable.rowsServices,
          dataTable.rowsWorks
        );
        if (opts.openConstructor) {
          // «← К просчёту» должен вернуть в сохранённый просчёт, а не в пустую форму
          await router.replace({ name: "calculate-create", query: { id: saved.id, isCreated: "false" } });
          router.push({ name: "constructor", query: { preOrderId: saved.id } });
          return;
        }
      } else {
        // id и статус (черновик / в заказах) при правке не трогаем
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
