import { ref, watch } from "vue";
import { useDebounceFn } from "@vueuse/core";
import { useArrival } from "@/stores/Arrival";

export function useArrivalFilters() {
  const storeArrival = useArrival();
  const searchQuery = ref("");

  const debouncedSearch = useDebounceFn(fetchSearchResults, 500);

  watch(searchQuery, (newValue) => {
    debouncedSearch(newValue);
  });

  async function fetchSearchResults(query?: string) {
    await storeArrival.fetchMaterialsData(query);
  }

  return {
    searchQuery,
    fetchSearchResults,
  };
}
