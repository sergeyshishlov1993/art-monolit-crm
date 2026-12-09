import { computed, ref } from "vue";
import { toNumber, round2, quantity, formatMoney } from "@/utils/money";

export function usePriceCalculation(dataTable) {
  const totalPrice = ref(0);
  const finalPrice = ref(0);

  // В просчёте все строки — цена × количество (как было).
  const sum = (rows) => rows.reduce((acc, row) => acc + toNumber(row.price) * quantity(row.quantity), 0);

  function calcTotalPrice() {
    totalPrice.value = round2(sum(dataTable.rowsMaterials) + sum(dataTable.rowsServices) + sum(dataTable.rowsWorks));
    finalPrice.value = totalPrice.value;
  }

  const formatFinalPrice = computed(() => formatMoney(finalPrice.value));

  return { totalPrice, finalPrice, formatFinalPrice, calcTotalPrice, formatCurrency: formatMoney };
}
