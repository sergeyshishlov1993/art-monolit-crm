import { useRouter } from "vue-router";
import { useOrders } from "@/stores/Orders";
import type { OrderListRow } from "@/stores/Orders";
import { confirmDelete } from "@/services/confirm";
import { tr } from "@/i18n";

// onMoved — заказ ушёл в архив или из архива
export function useOrdersActions(canWrite: boolean, onMoved: (id: string) => void) {
  const router = useRouter();
  const store = useOrders();

  const addItem = () => {
    router.push(
      `/create?id=id&accountNumber=${store.rows.length + 1}&isCreated=true`
    );
    store.clearDraft();
  };

  const openOrder = ({ id, isDraft, preOrderId, archivedAt }: OrderListRow) => {
    router.push(
      canWrite && !archivedAt
        ? { name: "orders-create", query: { id, accountNumber: store.rows.length, isCreated: String(!!isDraft), preOrderId: isDraft ? preOrderId : undefined } }
        : `/read-order?id=${id}`
    );
  };

  const setArchived = async (id: string, archived: boolean) => {
    await store.setOrderArchived(id, archived);
    if (!store.rows.some((r) => r.id === id)) onMoved(id);
  };

  const manageOrder = (row: OrderListRow) => {
    if (row.isDraft) return confirmDelete(tr("Удалить черновик заказа?"), store.deleteDraft);
    if (row.archivedAt) return setArchived(row.id, false);

    const stockMessage = row.status === "completed" || row.status === "cancelled" ? "" : tr(" Резерв материалов вернётся на склад.");
    return confirmDelete(
      tr("Перенести заказ «{0}» в архив?{1}", [row.name || row.order_number, stockMessage]),
      () => setArchived(row.id, true),
      { title: tr("Архивация заказа"), okLabel: tr("В архив") }
    );
  };

  return {
    addItem,
    openOrder,
    manageOrder,
  };
}
