import type { useOrders, OrderListRow } from "@/stores/Orders";
import type { OrderStatusOption } from "./useOrdersFilters";
import { tr } from "@/i18n";

export function useOrdersStatus(statusOptions: OrderStatusOption[], store: ReturnType<typeof useOrders>) {
  const getStatusClass = (status: string | null | undefined) => status ? `status-${status}` : "status-default";
  const statusLabel = (status: string | null | undefined) => statusOptions.find((option) => option.value === status)?.label ?? tr("Не выбрано");

  async function updateStatuses(row: OrderListRow) {
    return store.changeStatusOrder(row.id, row.activeStatuses, row.name);
  }

  return { getStatusClass, statusLabel, updateStatuses };
}
