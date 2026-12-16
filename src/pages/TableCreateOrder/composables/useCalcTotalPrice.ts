import { ref, computed } from "vue";
import { toMoney, round2, quantity, formatMoney } from "@/utils/money";
import type { CreateOrderDataTable } from "./useOrderManagement";

// Строка с ценой и количеством (у услуг и работ количества нет)
type PricedRow = Pick<CreateOrderDataTable["rowsMaterials"][number], "name" | "price" | "quantity" | "warehouseId" | "isCreatedMenedger">;
// Событие input поля скидки/предоплаты; без аргументов зовут из useTableManagement
type ValueEvent = { target?: { value?: string | null } | null };

// Незаполненная строка («Выбрать») не идёт ни в сумму, ни в PDF
export const isFilledRow = (row: PricedRow) => row.name !== "Выбрать" || !!row.warehouseId || !!row.isCreatedMenedger;

export function useCalcTotalPrice(dataTable: Pick<CreateOrderDataTable, "rowsMaterials" | "rowsServices" | "rowsWorks">) {
  const totalPrice = ref(0);
  const finalPrice = ref(0);
  const sale = ref(0);
  const prepayment = ref(0);

  const formatFinalPrice = computed(() => formatMoney(finalPrice.value));
  const formattedPrepayment = computed(() => formatMoney(prepayment.value));
  const formatSale = computed(() => formatMoney(sale.value));
  const formatTotalPrice = computed(() => formatMoney(totalPrice.value));

  const sum = (rows: PricedRow[], withQuantity?: boolean) => rows
    .filter(isFilledRow)
    .reduce((acc, row) => acc + toMoney(row.price) * (withQuantity ? Math.max(0, quantity(row.quantity)) : 1), 0);

  // Итог не уходит в минус: скидка — не больше суммы, предоплата — не больше суммы за вычетом скидки
  const updateFinalPrice = () => {
    sale.value = Math.min(sale.value, totalPrice.value);
    prepayment.value = Math.min(prepayment.value, round2(totalPrice.value - sale.value));
    return (finalPrice.value = round2(totalPrice.value - sale.value - prepayment.value));
  };

  function calcTotalPrice() {
    // Материалы — цена × количество; услуги и работы — по цене (как было).
    totalPrice.value = round2(
      sum(dataTable.rowsMaterials, true) + sum(dataTable.rowsServices) + sum(dataTable.rowsWorks)
    );
    updateFinalPrice();
  }

  const calcFinalPrice = (event?: ValueEvent | null, name?: "sale" | "prepayment") => {
    const typed = toMoney(event?.target?.value);
    const field = name === "sale" ? sale : name === "prepayment" ? prepayment : null;
    if (field) field.value = typed;
    const result = updateFinalPrice();
    // урезали — показать в поле допустимое значение (иначе в поле осталось бы введённое)
    if (field && event?.target && field.value !== typed) event.target.value = formatMoney(field.value);
    return result;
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
