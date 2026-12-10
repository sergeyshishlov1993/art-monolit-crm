import axios from "axios";
import { CalendarDate } from "@internationalized/date";
import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useOrders } from "@/stores/Orders";
import { useOrdersFilters } from "./useOrdersFilters";
import { useOrdersStatus } from "./useOrdersStatus";

const orders = [{ id: "order", status: "new", OrderStatuses: [{ new: true, layout: true }] }];
// Список и архив различаются только маршрутом
const route = vi.hoisted(() => ({ name: "orders" }));
vi.mock("vue-router", () => ({ useRoute: () => route }));

beforeEach(() => {
  vi.stubGlobal("localStorage", { getItem: () => null });
  setActivePinia(createPinia());
  vi.spyOn(axios, "get").mockResolvedValue({ data: { orders, currentPage: 1, perPage: 10, totalOrders: 1 } });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("поиск, итоги и пагинация сохраняют выбранные фильтры", async () => {
  vi.useFakeTimers();
  const filters = useOrdersFilters();
  await filters.selectStatus("layout");
  await filters.selectSource("Google");
  await filters.selectPeriod({ start: new CalendarDate(2026, 12, 1), end: new CalendarDate(2026, 12, 10) });
  filters.searchQuery.value = "Ирина";
  const search = filters.handlerSearch();
  await vi.advanceTimersByTimeAsync(500);
  await search;

  const params = { status: "layout", source: "Google", startDate: "2026-12-01", endDate: "2026-12-10", search: "Ирина" };
  expect(axios.get).toHaveBeenLastCalledWith(expect.stringMatching(/\/orders$/), { params: expect.objectContaining({ ...params, page: 1 }) });
  await useOrders().getOrdersPage(2, 20);
  expect(axios.get).toHaveBeenLastCalledWith(expect.stringMatching(/\/orders$/), { params: expect.objectContaining({ ...params, page: 2, per_page: 20 }) });
  await filters.handlerCalculationOrder();
  expect(axios.get).toHaveBeenLastCalledWith(expect.stringMatching(/\/orders\/calc-orders$/), { params: expect.objectContaining(params) });
});

it("основной статус берётся из заказа, а не из порядка флагов в ответе", async () => {
  const store = useOrders();
  const { statusLabel, getStatusClass } = useOrdersStatus(useOrdersFilters().statusOptions, store);
  await store.getOrders();
  const row = store.rows[0];
  expect(statusLabel(row.status)).toBe("Новый");
  expect(getStatusClass(row.status)).toBe("status-new");
  expect("activeStatuses" in row && row.activeStatuses).toEqual(["layout", "new"]);
});

it("экран архива запрашивает только архивные заказы", async () => {
  route.name = "orders-archive";
  await useOrdersFilters().applyFilters();
  expect(axios.get).toHaveBeenLastCalledWith(expect.stringMatching(/\/orders$/), { params: expect.objectContaining({ archived: true }) });
  route.name = "orders";
});
