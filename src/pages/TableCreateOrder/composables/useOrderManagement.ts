import { watch, ref } from "vue";
import type { Ref } from "vue";
import type { QVueGlobals } from "quasar";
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

// Вкладка фото: ключ в rowsPhotos (TabPhoto шлёт "carvings" | "artistic")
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

import { useValidation } from "@/composables/useValidation";

export function useOrderManagement(
  dataTable: CreateOrderDataTable,
  store: ReturnType<typeof useOrders>,
  $q: QVueGlobals,
  selectedSource: Ref<string>,
  userStore: ReturnType<typeof useUserStore>,
  totalPrice: Ref<number>,
  finalPrice: Ref<number>,
  prepayment: Ref<number>,
  sale: Ref<number>,
  route: RouteLocationNormalizedLoaded,
  router: Router,
) {
  const { validateCustomerData, validationTable } = useValidation($q);
  const isOrderCreated = ref(route.query.isCreated === "false");
  const isMoved = ref(route.query.isMoved === "true");
  const movedId = ref(route.query.preOrderId as string); // preOrderId в URL — одна строка (moveItem)

  function addPhoto(data: OrderFormPhoto[], type: PhotoType) {
    dataTable.rowsPhotos[type] = data;
  }

  // movedData — usePreOrders().movedPreOrders: после moveItem там полный просчёт, иначе {} и ниже уйдёт undefined, как и раньше
  function addMovedOrder(movedData: Partial<PreOrderWithRelations>) {
    const { address, comment, first_name, second_name, name, phone } =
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
    };
    // расхождение с бэком: totalPrice просчёта — строка, а ref числовой; кладётся как есть
    totalPrice.value = movedData.totalPrice as unknown as number;
    finalPrice.value = totalPrice.value;
    dataTable.rowsMaterials = movedData.PreOrderMaterials!;
    dataTable.rowsServices = movedData.PreOrderServices!;
    dataTable.rowsWorks = movedData.PreOrderWorks!;
  }

  const saveDraftToLocalStorage = () => {
    if (dataTable.customer.isPublic) {
      return;
    } 
      localStorage.setItem(
        "orderDraft",
        JSON.stringify({
          ...dataTable,
          createdAt: new Date().toISOString().replace("T", " ").slice(0, 19),
          isDraft: true,
          totalPrice: totalPrice.value,
          finalPrice: finalPrice.value,
          sale: sale.value,
          status: "new",
          prepayment: prepayment.value,
        })
      );
    
  };
  function sortPhotos(orderPhotoLinks: OrderPhotoLink[]) {
    // расхождение с бэком: у фото с бэка fileKey, а при сохранении бэк читает key
    const sorted = orderPhotoLinks.map((photo) => {
      dataTable.rowsPhotos[photo.type as PhotoType].push(photo); // type с бэка — тот, что прислал TabPhoto
    });

    return {
      // баг: sorted — массив undefined из map, поэтому тут всегда [] — рантайм не меняем
      carvings: (sorted as unknown as Partial<OrderFormPhotos>).carvings || [],
      artistic: (sorted as unknown as Partial<OrderFormPhotos>).artistic || [],
    };
  }

  watch(
    dataTable,
    (newVal, oldVal) => {
      saveDraftToLocalStorage();
    },
    { deep: true }
  );

  async function saveOrder() {
    isProcessing.value = true;

    if (finalPrice.value < 0) {
      $q.notify({ message: "Скидка и предоплата больше суммы заказа", color: "negative", icon: "error", position: "top-right" });
      isProcessing.value = false;
      return;
    }

    if (!validateCustomerData(dataTable.customer)) {
      isProcessing.value = false;
      console.warn("❌ Валидация не пройдена!");
      return;
    }

    if (!validationTable(dataTable.rowsDead, "Умерший")) {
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
          order.dataTable.rowsPhotos
        );

        if (isMoved.value) {
          await store.movePreOrderToOrder(movedId);
        }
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
      store.clearDraft();
      isOrderCreated.value = false;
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
    saveDraftToLocalStorage,
    saveOrder,
    isMoved,
    sortPhotos,
  };
}
