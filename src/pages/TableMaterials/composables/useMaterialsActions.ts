import { ref } from "vue";
import { useMaterials } from "@/stores/Materials";

export function useMaterialsActions() {
  const storeMaterials = useMaterials();
  const isProcessing = ref(false);

  async function clearTableMaterials() {
    await storeMaterials.clearTableMaterials();
    storeMaterials.rows = [];
  }

  return {
    clearTableMaterials,
    isProcessing,
  };
}
