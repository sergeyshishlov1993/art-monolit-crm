import { ref, watch } from "vue";
import { useDebounceFn } from "@vueuse/core";
import { useMaterials } from "@/stores/Materials";

export function useMaterialsFilters() {
  const storeMaterials = useMaterials();
  const searchQuery = ref("");
  const debouncedSearch = useDebounceFn(fetchSearchResults, 500);

  watch(searchQuery, (newValue) => {
    debouncedSearch(newValue);
  });

  async function fetchSearchResults(query?: string) {
    await storeMaterials.fetchMaterialsData(query);
  }

  return {
    searchQuery,
    fetchSearchResults,
  };
}
