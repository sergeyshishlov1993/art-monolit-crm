import { ref } from "vue";
import { useMaterials } from "@/stores/Materials";

export function useMaterialsActions() {
  const storeMaterials = useMaterials();
  const isProcessing = ref(false);

  function allowOnlyNumbers(event: KeyboardEvent, column: string) {
    if (column === "name") return;
    const charCode = event.which ? event.which : event.keyCode;
    if (
      charCode !== 8 &&
      charCode !== 9 &&
      charCode !== 13 &&
      (charCode < 48 || charCode > 57)
    ) {
      event.preventDefault();
    }
  }

  async function clearTableMaterials() {
    await storeMaterials.clearTableMaterials();
    storeMaterials.rows = [];
  }

  return {
    allowOnlyNumbers,
    clearTableMaterials,
    isProcessing,
  };
}
