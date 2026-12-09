import { computed, ref } from "vue";
import { toNumber, round2, quantity, formatMoney } from "@/utils/money";
import type { CreatePreOrderDataTable } from "./useOrderData";

// Строка с ценой и количеством (материалы, услуги, работы)
type PricedRow = { price?: number | string | null; quantity?: number | string | null };

export function usePriceCalculation(dataTable: CreatePreOrderDataTable) {
  const totalPrice = ref(0);
  const finalPrice = ref(0);

  // В просчёте все строки — цена × количество (как было).
  const sum = (rows: PricedRow[]) => rows.reduce((acc, row) => acc + toNumber(row.price) * quantity(row.quantity), 0);

  function calcTotalPrice() {
    totalPrice.value = round2(sum(dataTable.rowsMaterials) + sum(dataTable.rowsServices) + sum(dataTable.rowsWorks));
    finalPrice.value = totalPrice.value;
  }

  const formatFinalPrice = computed(() => formatMoney(finalPrice.value));

  return { totalPrice, finalPrice, formatFinalPrice, calcTotalPrice, formatCurrency: formatMoney };
}
