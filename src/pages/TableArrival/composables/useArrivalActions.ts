import { useArrival } from "@/stores/Arrival";

export function useArrivalActions() {
  const storeArrival = useArrival();

  function allowOnlyNumbers(event: KeyboardEvent, column: string) {
    if (column === "name") return;

    const charCode = event.which ? event.which : event.keyCode;
    if (
      charCode !== 8 && // Backspace
      charCode !== 9 && // Tab
      charCode !== 13 && // Enter
      (charCode < 48 || charCode > 57) // Только цифры
    ) {
      event.preventDefault();
    }
  }

  async function clearTableArrival() {
    await storeArrival.clearTableArrival();
    storeArrival.rows = [];
  }

  return {
    allowOnlyNumbers,
    clearTableArrival,
  };
}
