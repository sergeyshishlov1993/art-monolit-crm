import { useArrival } from "@/stores/Arrival";

export function useArrivalActions() {
  const storeArrival = useArrival();

  async function clearTableArrival() {
    await storeArrival.clearTableArrival();
    storeArrival.rows = [];
  }

  return {
    clearTableArrival,
  };
}
