import type { OrderWithRelations } from "@/types/api";

// «Есть позиции не в наличии»: камень заказа ещё не приехал. У закрытых заказов не показываем.
export const hasShortage = (order: Partial<Pick<OrderWithRelations, "status" | "archivedAt" | "OrderMaterials">>) =>
  !order.archivedAt &&
  !["completed", "cancelled"].includes(order.status ?? "") &&
  !!order.OrderMaterials?.some((m) => Number(m.deficit) > 0);
