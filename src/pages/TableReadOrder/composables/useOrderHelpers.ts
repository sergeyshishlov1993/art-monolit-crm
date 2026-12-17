import type { useOrders } from "@/stores/Orders";
import type { OrderPhotoLink } from "@/types/api";
import type { ReadOrderDataTable } from "./useOrderData";
import { burialText } from "@/utils/workshopOrder";

export function useOrderHelpers() {
  function sortPhotos(orderPhotoLinks: OrderPhotoLink[], dataTable: ReadOrderDataTable) {
    orderPhotoLinks.forEach((photo) => {
      // type null станет ключом "null", как и раньше
      if (!dataTable.rowsPhotos[photo.type as string]) {
        dataTable.rowsPhotos[photo.type as string] = [];
      }
      dataTable.rowsPhotos[photo.type as string].push(photo);
    });
  }

  function sortDataOrder(store: ReturnType<typeof useOrders>, dataTable: ReadOrderDataTable) {
    dataTable.rowsDead = store.oneOrder.OrderDeads;
    dataTable.rowsMaterials = store.oneOrder.OrderMaterials;
    dataTable.rowsServices = store.oneOrder.OrderServices;
    dataTable.rowsWorks = store.oneOrder.OrderWorks;
    // oneOrder после getOrdersById — загруженный заказ; если загрузка упала, падает здесь, как и раньше
    sortPhotos(store.oneOrder.OrderPhotoLinks!, dataTable);

    dataTable.rowsCustomer = {
      id: store.oneOrder.id,
      firstName: store.oneOrder.first_name,
      secondName: store.oneOrder.second_name,
      phone: store.oneOrder.phone,
      address: store.oneOrder.address,
      burial: burialText(store.oneOrder),
      comment: store.oneOrder.comment,
      createdAt: new Date(store.oneOrder.createdAt!),
    };
  }

  return {
    sortPhotos,
    sortDataOrder,
  };
}
