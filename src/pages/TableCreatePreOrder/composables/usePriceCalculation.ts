import { computed, ref } from "vue";
import { formatMoney } from "@/utils/money";
import { rowsTotal } from "@/utils/variants";
import type { CreatePreOrderDataTable } from "./useOrderData";

export function usePriceCalculation(dataTable: CreatePreOrderDataTable) {
  const totalPrice = ref(0);
  const finalPrice = ref(0);

  function calcTotalPrice() {
    totalPrice.value = rowsTotal([...dataTable.rowsMaterials, ...dataTable.rowsServices, ...dataTable.rowsWorks]);
    finalPrice.value = totalPrice.value;
  }

  const formatFinalPrice = computed(() => formatMoney(finalPrice.value));

  return { totalPrice, finalPrice, formatFinalPrice, calcTotalPrice, formatCurrency: formatMoney };
}
