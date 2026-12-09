import { ref } from "vue";
import { useOrders } from "@/stores/Orders";
import type { useUserStore } from "@/stores/User";

// Аргумент события @request у q-table (нужна только пагинация)
type TableRequest = { pagination: { page: number; rowsPerPage: number } };

export function useOrdersPagination(storeUser: ReturnType<typeof useUserStore>) {
  const store = useOrders();
  const loading = ref(false);

  const onRequest = async (params: TableRequest) => {
    loading.value = true;

    try {
      const { page, rowsPerPage } = params.pagination;
      await store.getOrders(
        null,
        null,
        null,
        null,
        page || 1,
        rowsPerPage || 10,
        storeUser.user!.address // магазин пользователя; user есть после входа
      );
    } catch (error) {
      console.error("❌ Ошибка загрузки заказов:", error);
    } finally {
      loading.value = false;
    }
  };

  return {
    loading,
    onRequest,
  };
}
