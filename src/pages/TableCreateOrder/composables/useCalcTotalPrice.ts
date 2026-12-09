import { ref, computed } from "vue";
import { toNumber, round2, quantity, formatMoney } from "@/utils/money";
import type { CreateOrderDataTable } from "./useOrderManagement";

// Строка с ценой и количеством (у услуг и работ количества нет)
type PricedRow = { price?: number | string | null; quantity?: number | string | null };
// Событие input поля скидки/предоплаты; без аргументов зовут из useTableManagement
type ValueEvent = { target?: { value?: string | null } | null };

export function useCalcTotalPrice(dataTable: Pick<CreateOrderDataTable, "rowsMaterials" | "rowsServices" | "rowsWorks">) {
  const totalPrice = ref(0);
  const finalPrice = ref(0);
  const sale = ref(0);
  const prepayment = ref(0);

  const formatFinalPrice = computed(() => formatMoney(finalPrice.value));
  const formattedPrepayment = computed(() => formatMoney(prepayment.value));
  const formatSale = computed(() => formatMoney(sale.value));
  const formatTotalPrice = computed(() => formatMoney(totalPrice.value));

  const sum = (rows: PricedRow[], withQuantity?: boolean) =>
    rows.reduce((acc, row) => acc + toNumber(row.price) * (withQuantity ? quantity(row.quantity) : 1), 0);

  const updateFinalPrice = () => (finalPrice.value = round2(totalPrice.value - sale.value - prepayment.value));

  function calcTotalPrice() {
    // Материалы — цена × количество; услуги и работы — по цене (как было).
    totalPrice.value = round2(
      sum(dataTable.rowsMaterials, true) + sum(dataTable.rowsServices) + sum(dataTable.rowsWorks)
    );
    updateFinalPrice();
  }

  const calcFinalPrice = (event?: ValueEvent | null, name?: "sale" | "prepayment") => {
    if (name === "sale") sale.value = toNumber(event?.target?.value);
    if (name === "prepayment") prepayment.value = toNumber(event?.target?.value);
    return updateFinalPrice();
  };

  return {
    calcTotalPrice,
    totalPrice,
    finalPrice,
    sale,
    prepayment,
    calcFinalPrice,
    formatFinalPrice,
    formattedPrepayment,
    formatSale,
    formatTotalPrice,
  };
}
