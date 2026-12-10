import { toast } from "vue-sonner";
import { computed } from "vue";
import type { CreatePreOrderDataTable } from "./useOrderData";

export function useValidationOrder(dataTable: CreatePreOrderDataTable) {

  function isNotEmpty(value: unknown) {
    return value !== null && value !== undefined && value !== "";
  }

  function validateCustomerData() {
    if (!dataTable.customer || !isNotEmpty(dataTable.customer.name)) {
      toast.error("Имя клиента не может быть пустым!");
      return false;
    }
    return true;
  }

  const isValid = computed(() => {
    return validateCustomerData();
  });

  return {
    validateCustomerData,
    isValid,
  };
}
