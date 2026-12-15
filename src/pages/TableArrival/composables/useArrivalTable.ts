import { ref, onMounted } from "vue";
import { useArrival } from "@/stores/Arrival";
import { dateLocale } from "@/i18n";

export function useArrivalTable() {
  const storeArrival = useArrival();

  const pagination = ref({
    sortBy: "createdAt",
    descending: true,
    rowsPerPage: 10,
  });

  onMounted(async () => {
    await storeArrival.fetchMaterialsData();
  });

  function formatDate(dateString: string | number | Date) {
    const date = new Date(dateString);
    return date.toLocaleDateString(dateLocale, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }

  return {
    storeArrival,
    pagination,
    formatDate,
  };
}
