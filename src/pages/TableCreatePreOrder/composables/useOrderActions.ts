import { ref } from "vue";
import type { ComputedRef, Ref } from "vue";
import { useRouter, useRoute } from "vue-router";
import { usePreOrders } from "@/stores/PreOrders";
import type { useUserStore } from "@/stores/User";
import { deleteDraft } from "@/services/mockupDrafts";
import type { CreatePreOrderDataTable } from "./useOrderData";
import type { useVariants } from "./useVariants";
import type { SiteProduct } from "@/utils/mockup";

export function useOrderActions(
  dataTable: CreatePreOrderDataTable,
  userStore: ReturnType<typeof useUserStore>,
  selectedSource: Ref<string>,
  variants: ReturnType<typeof useVariants>,
  removedMockups: Ref<string[]>,
  isOrderCreated: Ref<boolean>,
  isValid: ComputedRef<boolean>,
  product: Ref<SiteProduct | null | undefined>
) {
  const isProcessing = ref(false);
  const router = useRouter();
  const route = useRoute();
  const storePreOrder = usePreOrders();

  // openConstructor: после сохранения сразу собрать предварительный макет (draft — открыть этот) для открытого варианта.
  async function saveOrder(opts: { openConstructor?: boolean; draft?: string } = {}) {
    isProcessing.value = true;

    if (!isValid.value) {
      isProcessing.value = false;
      console.warn("❌ Валидация не пройдена!");
      return;
    }

    const rows = variants.allRows();
    const order = {
      ...dataTable.customer,
      storeAddress: userStore.user!.address, // user есть после входа
      source: selectedSource.value,
      ...(typeof route.query.siteLeadId === "string" ? { siteLeadId: route.query.siteLeadId } : {}),
      product: product.value ?? null,
      variants: variants.variants.value,
      variantNames: variants.names.value,
      totalPrice: variants.totalOf(variants.variants.value[0]), // в списке и аналитике — первый вариант
      currentData: storePreOrder.getCurrentDate(),
    };

    try {
      let id = route.query.id as string; // id в URL — одна строка
      if (!isOrderCreated.value) {
        const saved = await storePreOrder.createPreOrder(
          { id: crypto.randomUUID(), ...order, isDraft: true, isPublic: false },
          rows.rowsMaterials,
          rows.rowsServices,
          rows.rowsWorks
        );
        id = saved.id;
      } else {
        // id и статус (черновик / в заказах) при правке не трогаем
        await storePreOrder.updatePreOrder(
          id,
          order,
          rows.rowsMaterials,
          rows.rowsServices,
          rows.rowsWorks
        );
      }

      if (opts.openConstructor) {
        // «← К просчёту» должен вернуть в сохранённый просчёт на тот же вариант, а не в пустую форму.
        // Отмеченные на удаление макеты остаются: их удаляет только «Сохранить».
        const variant = String(variants.active.value);
        await router.replace({ name: "calculate-create", query: { ...(isOrderCreated.value ? route.query : {}), id, isCreated: "false", variant } });
        router.push({ name: "constructor", query: { preOrderId: id, variant, ...(opts.draft && { draft: opts.draft }) } });
        return;
      }
      for (const draft of removedMockups.value) await deleteDraft(draft);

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
