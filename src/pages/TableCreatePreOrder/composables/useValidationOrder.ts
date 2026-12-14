import { computed } from "vue";
import type { CreatePreOrderDataTable } from "./useOrderData";

export function useValidationOrder(dataTable: CreatePreOrderDataTable) {
  const validateCustomerData = () => !!dataTable.customer?.name?.trim();
  const isValid = computed(validateCustomerData);

  return {
    validateCustomerData,
    isValid,
  };
}
