import { watch, ref } from "vue";
import type { Ref } from "vue";
import { toast } from "vue-sonner";
import type { RouteLocationNormalizedLoaded, Router } from "vue-router";
import type {
  useOrders,
  OrderFormDead,
  OrderFormMaterial,
  OrderFormPhoto,
  OrderFormPhotos,
  OrderFormService,
  OrderFormWork,
} from "@/stores/Orders";
import type { useUserStore } from "@/stores/User";
import type { Order, OrderPhotoLink, PreOrderWithRelations } from "@/types/api";

// Вкладка фото: ключ в rowsPhotos (TabPhoto шлёт "carvings" | "artistic" | "mockups" | "installed")
export type PhotoType = keyof OrderFormPhotos;
// dataTable формы заказа (reactive из index.vue); его же пишут в черновик orderDraft
export interface CreateOrderDataTable {
  customer: Partial<Order>;
  rowsDead: OrderFormDead[];
  rowsMaterials: OrderFormMaterial[];
  rowsServices: OrderFormService[];
  rowsWorks: OrderFormWork[];
  // в index.vue обе вкладки заданы сразу
  rowsPhotos: Required<OrderFormPhotos>;
}

const isProcessing = ref(false);

import { variantOf } from "@/utils/variants";
import { useValidation } from "@/composables/useValidation";
import { tr } from "@/i18n";

export function useOrderManagement(
  dataTable: CreateOrderDataTable,
  store: ReturnType<typeof useOrders>,
  selectedSource: Ref<string | null>,
  userStore: ReturnType<typeof useUserStore>,
  totalPrice: Ref<number>,
  finalPrice: Ref<number>,
  prepayment: Ref<number>,
  sale: Ref<number>,
  route: RouteLocationNormalizedLoaded,
  router: Router,
) {
  const { validateCustomerData, validationTable } = useValidation();
  const isOrderCreated = ref(route.query.isCreated === "false");
  const movedId = typeof route.query.preOrderId === "string" ? route.query.preOrderId : null;

  // Какие варианты просчёта переносим (&variants=1,3); null — просчёт с одним вариантом.
  const movedVariants = typeof route.query.variants === "string" ? route.query.variants.split(",").map(Number) : null;

  function addPhoto(data: OrderFormPhoto[], type: PhotoType) {
    dataTable.rowsPhotos[type] = data;
  }

  function addMovedOrder(movedData: PreOrderWithRelations) {
    const { address, comment, first_name, second_name, name, phone, source } =
      movedData;

    dataTable.customer = {
      address,
      comment,
      first_name,
      second_name,
      name,
      phone,
      status: "new",
      isPublic: false,
      ...(movedVariants && { variants: movedVariants }),
    };
    selectedSource.value = source;
    const chosen = (row: { variant?: number }) => !movedVariants || movedVariants.includes(variantOf(row));
    dataTable.rowsMaterials = movedData.PreOrderMaterials.filter(chosen);
    dataTable.rowsServices = movedData.PreOrderServices.filter(chosen);
    dataTable.rowsWorks = movedData.PreOrderWorks.filter(chosen);
  }

  watch([dataTable, selectedSource, sale, prepayment], () => {
    if (isOrderCreated.value) return;
    localStorage.setItem("orderDraft", JSON.stringify({
      ...dataTable,
      preOrderId: movedId,
      source: selectedSource.value,
      createdAt: new Date().toISOString().replace("T", " ").slice(0, 19),
      isDraft: true,
      totalPrice: totalPrice.value,
      finalPrice: finalPrice.value,
      sale: sale.value,
      status: "new",
      prepayment: prepayment.value,
    }));
  }, { deep: true });
  // Раскладывает фото заказа по вкладкам (type с бэка — тот, что прислал TabPhoto).
  // Бэк отдаёт fileKey, а при сохранении читает key — без него фото пропускается и описание не обновляется.
  function sortPhotos(orderPhotoLinks: OrderPhotoLink[]) {
    orderPhotoLinks.forEach((photo) => {
      dataTable.rowsPhotos[photo.type as PhotoType].push({ ...photo, key: photo.fileKey });
    });
  }

  async function saveOrder() {
    isProcessing.value = true;

    if (finalPrice.value < 0) {
      toast.error(tr("Скидка и предоплата больше суммы заказа"));
      isProcessing.value = false;
      return;
    }

    if (!validateCustomerData(dataTable.customer)) {
      isProcessing.value = false;
      console.warn("❌ Валидация не пройдена!");
      return;
    }

    if (!validationTable(dataTable.rowsDead, tr("Умерший"))) {
      isProcessing.value = false;
      console.warn("❌ Валидация не пройдена!");
      return;
    }

    const order = {
      id: crypto.randomUUID(),
      ...dataTable.customer,
      source: selectedSource.value,
      prepayment: prepayment.value,
      pay: finalPrice.value,
      sale: sale.value,
      status: "new",
      totalPrice: totalPrice.value,
      storeAddress: userStore.user!.address, // user есть после входа
      isPublic: true,
      currentData: store.getCurrentDate(),

      dataTable: {
        rowsDead: dataTable.rowsDead,
        rowsMaterials: dataTable.rowsMaterials,
        rowsServices: dataTable.rowsServices,
        rowsWorks: dataTable.rowsWorks,
        rowsPhotos: dataTable.rowsPhotos,
      },
    };

    try {
      if (!isOrderCreated.value) {
        await store.createOrder(
          order,
          order.dataTable.rowsDead,
          order.dataTable.rowsMaterials,
          order.dataTable.rowsServices,
          order.dataTable.rowsWorks,
          order.dataTable.rowsPhotos,
          movedId ?? undefined
        );
      } else {
        await store.updateOrder(
          route.query.id as string, // id в URL — одна строка
          order,
          order.dataTable.rowsDead,
          order.dataTable.rowsMaterials,
          order.dataTable.rowsServices,
          order.dataTable.rowsWorks,
          order.dataTable.rowsPhotos
        );
      }

      // Черновик чистим и уходим только после успешного сохранения.
      if (!isOrderCreated.value) store.clearDraft();
      router.push("/orders");
    } catch (error) {
      console.error("Помилка при збереженні замовлення:", error);
    } finally {
      isProcessing.value = false;
    }
  }

  return {
    addPhoto,
    dataTable,
    addMovedOrder,
    isOrderCreated,
    isProcessing,
    saveOrder,
    movedId,
    movedVariants,
    sortPhotos,
  };
}
