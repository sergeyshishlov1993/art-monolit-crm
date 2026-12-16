import { useDebounceFn } from "@vueuse/core";
import { ref } from "vue";
import { usePreOrders } from "@/stores/PreOrders";
import { useOwner } from "@/stores/Owner";
import type { PreOrdersListQuery } from "@/types/api";

// Вариант статуса в фильтре
export type PreOrderStatusOption = { label: string; value: NonNullable<PreOrdersListQuery["status"]> };
// Диапазон периода (строки YYYY-MM-DD)
type DateRange = { from: string; to: string };

export function usePreOrderFilters() {
  const store = usePreOrders();
  const storeOwner = useOwner();

  const formattedDateRange = ref("");
  const selectedDateRange = ref({ from: "", to: "" });
  const selectedStores = ref<string | null>(null);
  const searchQuery = ref("");
  const showCalendar = ref(false);
  const statusOptions = ref<PreOrderStatusOption[]>([
    { label: "Просчет", value: "isDraft" },
    { label: "В заказах", value: "isPublic" },
  ]);
  const selectedStatus = ref<string | PreOrderStatusOption>("Просчет");

  const formatDate = (date: string) => {
    const [year, month, day] = date.split("-");
    return `${day}.${month}.${year}`;
  };

  // Список с первой страницы по всем выбранным фильтрам сразу
  const load = () =>
    store.getPreOrders(
      typeof selectedStatus.value === "string" ? null : selectedStatus.value.value,
      selectedDateRange.value.from,
      selectedDateRange.value.to,
      searchQuery.value,
      1,
      undefined,
      selectedStores.value && storeOwner.storeOptions.find((s) => s.id === selectedStores.value)?.name
    );

  const updateFormattedDateRange = async (range: DateRange | null) => {
    if (range?.from && range?.to) {
      formattedDateRange.value = `${formatDate(range.from)} - ${formatDate(
        range.to
      )}`;
      await load();
    } else {
      formattedDateRange.value = "";
    }

    showCalendar.value = false;
  };

  const handleStoreChange = load;

  const filterStatus = async (status: PreOrderStatusOption) => {
    selectedStatus.value = status;
    await load();
  };

  // «Все» в полосе статусов: запрос без статуса
  const clearStatus = async () => {
    selectedStatus.value = "Просчет";
    await load();
  };

  const handlerSearch = useDebounceFn(load, 500);

  async function resetFilters() {
    selectedDateRange.value = { from: "", to: "" };
    formattedDateRange.value = "";
    selectedStatus.value = "Просчет";
    searchQuery.value = "";

    await load();
  }

  return {
    formattedDateRange,
    selectedDateRange,
    selectedStores,
    statusOptions,
    selectedStatus,
    searchQuery,
    showCalendar,
    updateFormattedDateRange,
    handleStoreChange,
    filterStatus,
    clearStatus,
    handlerSearch,
    resetFilters,
    formatDate,
  };
}
