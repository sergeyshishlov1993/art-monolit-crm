import { ref, watch } from "vue";
import { useDebounceFn } from "@vueuse/core";
import { useDefective } from "@/stores/Defective";

export function useDefectiveFilters() {
  const storeDefective = useDefective();
  const searchQuery = ref("");

  const debouncedSearch = useDebounceFn(fetchSearchResults, 500);

  watch(searchQuery, (newValue) => {
    debouncedSearch(newValue);
  });

  async function fetchSearchResults(query?: string) {
    await storeDefective.getDefectiveData(query);
  }

  // Сразу, без задержки поиска
  const reset = () => {
    searchQuery.value = "";
    fetchSearchResults();
  };

  return {
    searchQuery,
    reset,
  };
}
