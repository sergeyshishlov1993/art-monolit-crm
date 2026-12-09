import { debounce } from "quasar";
import { ref } from "vue";
import { useOrders } from "@/stores/Orders";
import { useOwner } from "@/stores/Owner";
import type { StoreOption } from "@/stores/Owner";
import type { OrderStatusKey, PublicUser } from "@/types/api";

// Вариант статуса в q-select (фильтр и колонка статуса)
export type OrderStatusOption = { label: string; value: OrderStatusKey };
// Диапазон из q-date range (mask YYYY-MM-DD)
type DateRange = { from: string; to: string };

export function useOrdersFilters() {
  const formattedDateRange = ref("");
  const selectedDateRange = ref({ from: "", to: "" });
  const selectedStores = ref<string | null>(null);
  const selectedStatus = ref<string | OrderStatusOption>("Новый");
  const searchQuery = ref("");
  const showCalendar = ref(false);
  const store = useOrders();
  const storeOwner = useOwner();
  const selectedSource = ref("");

  const user = ref<PublicUser | null>(null);

  if (typeof window !== "undefined") {
    const userData = localStorage.getItem("user");
    user.value = userData ? JSON.parse(userData) : null;
  }

  // расхождение с бэком: storeAdress — то строка адреса, то объект магазина (handleStoreChange); в getOrders уходит как есть
  const storeAdress = ref<string | StoreOption | undefined>(user.value?.address || "");

  const statusOptions: OrderStatusOption[] = [
    { label: "Новый", value: "new" },
    { label: "Макет", value: "layout" },
    { label: "Принят Макет", value: "layout_accepted" },
    { label: "Гравировка(Фронт)", value: "engraving_front" },
    { label: "Гравировка(Реверс)", value: "engraving_reverse" },
    { label: "Гравировка(Плита)", value: "engraving_plate" },
    { label: "Гравировка(Тумба)", value: "engraving_stand" },
    { label: "Фрезеровка", value: "milling" },
    { label: "Бетонирование", value: "concreting" },
    { label: "Укладка плитки", value: "laying_tiles" },
    { label: "Установка", value: "installation" },
    { label: "Завершен", value: "completed" },
  ];

  const formatDate = (date: string) => {
    const [year, month, day] = date.split("-");
    return `${day}.${month}.${year}`;
  };

  const updateFormattedDateRange = async (range: DateRange | null) => {
    if (range?.from && range?.to) {
      formattedDateRange.value = `${formatDate(range.from)} - ${formatDate(
        range.to
      )}`;
      await store.getOrders(
        null,
        selectedDateRange.value.from,
        selectedDateRange.value.to,
        // расхождение с бэком: имя магазина уходит в search; у строки адреса name нет — уйдёт undefined
        storeAdress.value ? (storeAdress.value as StoreOption).name : null
      );

      await store.calculateOrders(
        selectedDateRange.value.from,
        selectedDateRange.value.to
      );
    } else {
      formattedDateRange.value = "";
    }
    showCalendar.value = false;
  };

  const filterStatus = async (status: OrderStatusOption) => {
    await store.getOrders(
      status.value,
      null,
      null,
      null,
      null,
      null,
      storeAdress.value
    );
  };

  const handlerCalculationOrder = async () => {
    await store.calculateOrders(
      selectedDateRange.value.from,
      selectedDateRange.value.to,
      // строка адреса даёт undefined, пустое значение упадёт — как и раньше
      (storeAdress.value as StoreOption).name,
      selectedSource.value
    );
  };

  const handleStoreChange = async (storeId: string | null) => {
    storeAdress.value = storeOwner.storeOptions.find((s) => s.id === storeId);
    await store.getOrders(
      null,
      null,
      null,
      null,
      null,
      null,
      // id приходит из storeOptions — магазин найдётся
      storeAdress.value!.name
    );

    await store.calculateOrders(null, null, storeAdress.value!.name);
  };

  const handlerSearch = debounce(async () => {
    await store.getOrders(
      null,
      null,
      null,
      searchQuery.value,
      null,
      null,
      storeAdress.value
    );
  }, 500);

  const resetFilters = async () => {
    selectedDateRange.value = { from: "", to: "" };
    formattedDateRange.value = "";
    selectedStatus.value = "Новый";
    searchQuery.value = "";
    storeAdress.value =
      storeAdress.value !== "Все магазины" ? storeAdress.value : "";
    selectedSource.value = "";

    store.totalOrders = 0;
    store.totalSum = 0;

    await store.getOrders(
      null,
      null,
      null,
      null,
      null,
      null,
      storeAdress.value
    );
  };

  const selectSource = async (select: string) => {
    selectedSource.value = select;

    await store.getOrders(
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      selectedSource.value
    );

    await store.calculateOrders(null, null, null, selectedSource.value);
  };

  return {
    formattedDateRange,
    selectedDateRange,
    selectedStores,
    selectedStatus,
    searchQuery,
    statusOptions,
    updateFormattedDateRange,
    filterStatus,
    handleStoreChange,
    handlerSearch,
    resetFilters,
    formatDate,
    selectedSource,
    selectSource,
    handlerCalculationOrder,
  };
}
