import { useDebounceFn } from "@vueuse/core";
import { computed, ref, shallowRef } from "vue";
import type { DateRange } from "reka-ui";
import { useRoute } from "vue-router";
import { useOrders } from "@/stores/Orders";
import { useOwner } from "@/stores/Owner";
import { useUserStore } from "@/stores/User";
import type { OrderStatusKey, OrdersCalcQuery } from "@/types/api";
import { tr } from "@/i18n";

// Вариант статуса (фильтр и колонка статуса)
export type OrderStatusOption = { label: string; value: OrderStatusKey };
export function useOrdersFilters() {
  const period = shallowRef<DateRange>({ start: undefined, end: undefined });
  const selectedDateRange = ref<{ from: string; to: string }>();
  const selectedStores = ref<string | null>(null);
  const selectedStatus = ref<OrderStatusKey | null>(null);
  const searchQuery = ref("");
  // Архив — отдельный экран /orders/archive с тем же списком
  const route = useRoute();
  const showArchive = computed(() => route.name === "orders-archive");
  const store = useOrders();
  const storeOwner = useOwner();
  const storeUser = useUserStore();
  const selectedSource = ref("");

  const statusOptions: OrderStatusOption[] = [
    { label: tr("Новый"), value: "new" },
    { label: tr("Макет"), value: "layout" },
    { label: tr("Принят Макет"), value: "layout_accepted" },
    { label: tr("Гравировка(Фронт)"), value: "engraving_front" },
    { label: tr("Гравировка(Реверс)"), value: "engraving_reverse" },
    { label: tr("Гравировка(Плита)"), value: "engraving_plate" },
    { label: tr("Гравировка(Тумба)"), value: "engraving_stand" },
    { label: tr("Фрезеровка"), value: "milling" },
    { label: tr("Бетонирование"), value: "concreting" },
    { label: tr("Укладка плитки"), value: "laying_tiles" },
    { label: tr("Установка"), value: "installation" },
    { label: tr("Завершен"), value: "completed" },
    { label: tr("Отменён"), value: "cancelled" },
  ];

  const formattedDateRange = computed(() => {
    const range = selectedDateRange.value;
    return range ? [range.from, range.to].map((date) => date.split("-").reverse().join(".")).join(" - ") : "";
  });
  const query = computed<OrdersCalcQuery>(() => ({
    status: selectedStatus.value ?? undefined,
    startDate: selectedDateRange.value?.from,
    endDate: selectedDateRange.value?.to,
    search: searchQuery.value.trim() || undefined,
    storeAddress: storeOwner.storeOptions.find((store) => store.id === selectedStores.value)?.name ?? storeUser.user?.address ?? undefined,
    source: selectedSource.value || undefined,
    archived: showArchive.value || undefined,
  }));

  const applyFilters = () => store.getOrders(query.value);
  const handlerSearch = useDebounceFn(applyFilters, 500);
  const handlerCalculationOrder = () => store.calculateOrders(query.value);

  const selectPeriod = (range: DateRange) => {
    if (!range.start || !range.end) return;
    selectedDateRange.value = { from: range.start.toString(), to: range.end.toString() };
    return applyFilters();
  };
  const selectStatus = (value: string | null) => {
    selectedStatus.value = statusOptions.find((option) => option.value === value)?.value ?? null;
    return applyFilters();
  };
  const handleStoreChange = (value: unknown) => {
    selectedStores.value = value ? String(value) : null;
    return applyFilters();
  };
  const selectSource = (value: string) => {
    selectedSource.value = value;
    return applyFilters();
  };
  const resetFilters = () => {
    period.value = { start: undefined, end: undefined };
    selectedDateRange.value = undefined;
    selectedStores.value = null;
    selectedStatus.value = null;
    searchQuery.value = "";
    selectedSource.value = "";
    return applyFilters();
  };

  return {
    showArchive,
    formattedDateRange,
    period,
    selectedStores,
    selectedStatus,
    searchQuery,
    statusOptions,
    selectPeriod,
    selectStatus,
    handleStoreChange,
    handlerSearch,
    resetFilters,
    selectedSource,
    selectSource,
    handlerCalculationOrder,
    applyFilters,
    query,
  };
}
