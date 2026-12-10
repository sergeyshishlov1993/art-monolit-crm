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

  const updateFormattedDateRange = async (range: DateRange | null) => {
    if (range?.from && range?.to) {
      formattedDateRange.value = `${formatDate(range.from)} - ${formatDate(
        range.to
      )}`;
      await store.getPreOrders(
        null,
        selectedDateRange.value.from,
        selectedDateRange.value.to
      );
    } else {
      formattedDateRange.value = "";
    }

    showCalendar.value = false;
  };

  const handleStoreChange = async (storeId: string | null) => {
    const storeAddress = storeOwner.storeOptions.find((s) => s.id === storeId);
    await store.getPreOrders(
      null,
      null,
      null,
      null,
      null,
      null,
      storeAddress ? storeAddress.name : null
    );
  };

  const filterStatus = async (status: PreOrderStatusOption) => {
    selectedStatus.value = status;
    await store.getPreOrders(status.value);
  };

  // «Все» в полосе статусов: запрос без статуса
  const clearStatus = async () => {
    selectedStatus.value = "Просчет";
    await store.getPreOrders();
  };

  const handlerSearch = useDebounceFn(async () => {
    await store.getPreOrders(null, null, null, searchQuery.value);
  }, 500);

  async function resetFilters() {
    selectedDateRange.value = { from: "", to: "" };
    formattedDateRange.value = "";
    selectedStatus.value = "Просчет";
    searchQuery.value = "";

    await store.getPreOrders();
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
