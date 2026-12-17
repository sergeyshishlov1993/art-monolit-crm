import { toast } from "vue-sonner";
import { tr } from "@/i18n";

const isEmpty = (value: unknown) =>
  value === null || value === undefined || (typeof value === "string" && value.trim().length === 0);

// Необязательные поля заказчика и умершего: пустыми можно сохранять.
const OPTIONAL = new Set(["siteUrl", "readyDate", "installDate", "installTime", "burialCemetery", "burialSection", "burialRow", "burialPlot", "epitaph"]);

export function useValidation() {
  function validateCustomerData(customer: Record<string, unknown>) {
    if (!isEmpty(customer.installDate) && isEmpty(customer.installTime)) {
      toast.error(tr("Укажите время установки"));
      return false;
    }
    if (!Object.entries(customer).some(([key, value]) => !OPTIONAL.has(key) && isEmpty(value))) return true;
    toast.error(tr("Данные о заказчике внесены не полностью"));
    return false;
  }

  function validationTable(tableData: Record<string, unknown>[], tableName: string) {
    // тост — на каждую строку с пустым полем, как раньше
    let isValid = true;
    for (const row of tableData) {
      if (!Object.entries(row).some(([key, value]) => !OPTIONAL.has(key) && isEmpty(value))) continue;
      toast.error(tr("В таблице \"{0}\" поля не могут буть пустими.", [tableName]));
      isValid = false;
    }
    return isValid;
  }

  return { validateCustomerData, validationTable };
}
