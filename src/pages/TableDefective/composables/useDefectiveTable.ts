import { ref, onMounted } from "vue";
import { useDefective } from "@/stores/Defective";
import { dateLocale } from "@/i18n";

export function useDefectiveTable() {
  const storeDefective = useDefective();

  const pagination = ref({
    sortBy: "createdAt",
    descending: true,
    rowsPerPage: 10,
  });

  onMounted(async () => {
    await storeDefective.getDefectiveData();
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
    storeDefective,
    pagination,
    formatDate,
  };
}
