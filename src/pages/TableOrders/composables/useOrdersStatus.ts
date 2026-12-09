import type { useOrders, OrderListRow } from "@/stores/Orders";
import type { OrderStatusKey } from "@/types/api";
import type { OrderStatusOption } from "./useOrdersFilters";

export function useOrdersStatus(statusOptions: OrderStatusOption[], store: ReturnType<typeof useOrders>) {
  const getStatusClass = (statuses: OrderStatusKey[] | undefined) => {
    if (!statuses || statuses.length === 0) return "status-default";
    const lastStatus = statuses[statuses.length - 1];
    return `status-${lastStatus}`;
  };

  function lastActiveStatus(activeStatuses: OrderStatusKey[] | undefined) {
    if (!activeStatuses || !activeStatuses.length) return "Не выбрано";
    const lastValue = activeStatuses[activeStatuses.length - 1];
    return (
      statusOptions.find((option) => option.value === lastValue)?.label ||
      "Не выбрано"
    );
  }

  async function updateStatuses(row: OrderListRow) {
    if (row.activeStatuses.length) {
      await store.changeStatusOrder(row.id, row.activeStatuses, row.name);
    } else {
      await store.changeStatusOrder(row.id, [], row.name);
    }
  }

  return { getStatusClass, lastActiveStatus, updateStatuses };
}
