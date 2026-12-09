import { ref } from "vue";
import { useOrders } from "@/stores/Orders";

// Аргумент события @request у q-table (нужна только пагинация)
type TableRequest = { pagination: { page: number; rowsPerPage: number } };

export function useOrdersPagination() {
  const store = useOrders();
  const loading = ref(false);

  const onRequest = async (params: TableRequest) => {
    loading.value = true;

    try {
      const { page, rowsPerPage } = params.pagination;
      // фильтры — из последнего запроса (первая загрузка, окно фильтров, поиск)
      await store.getOrdersPage(page || 1, rowsPerPage || 10);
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
