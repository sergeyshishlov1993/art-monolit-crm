import { onMounted } from "vue";
import { useOwner } from "@/stores/Owner";

export function useOrdersStoreInit(applyFilters: () => Promise<void>) {
  const storeOwner = useOwner();

  onMounted(() => Promise.all([applyFilters(), storeOwner.getAllStores()]));
}
