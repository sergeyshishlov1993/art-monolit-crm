import { toast } from "vue-sonner";

const isEmpty = (value: unknown) =>
  value === null || value === undefined || (typeof value === "string" && value.trim().length === 0);

// Необязательные поля заказчика: пустыми можно сохранять.
const OPTIONAL = new Set(["siteUrl", "readyDate", "installDate", "installTime"]);

export function useValidation() {
  function validateCustomerData(customer: Record<string, unknown>) {
    if (!isEmpty(customer.installDate) && isEmpty(customer.installTime)) {
      toast.error("Укажите время установки");
      return false;
    }
    if (!Object.entries(customer).some(([key, value]) => !OPTIONAL.has(key) && isEmpty(value))) return true;
    toast.error("Данные о заказчике внесены не полностью");
    return false;
  }

  function validationTable(tableData: Record<string, unknown>[], tableName: string) {
    // тост — на каждую строку с пустым полем, как раньше
    let isValid = true;
    for (const row of tableData) {
      if (!Object.values(row).some(isEmpty)) continue;
      toast.error(`В таблице "${tableName}" поля не могут буть пустими.`);
      isValid = false;
    }
    return isValid;
  }

  return { validateCustomerData, validationTable };
}
