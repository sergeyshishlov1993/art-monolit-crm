import type { Directive } from "vue";

// v-numeric — в поле можно ввести только число: цифры и одну точку (запятая сама становится точкой).
// Ловит набор, вставку и перетаскивание (keypress вставку не ловил, поэтому буквы пролезали). v-numeric="false" — поле обычное (колонка «Название» в таблицах).
export const numeric: Directive<HTMLElement, boolean | undefined> = {
  created(el, binding) {
    const input = el instanceof HTMLInputElement ? el : el.querySelector("input");
    input?.addEventListener("beforeinput", (event) => {
      if (binding.value === false || !event.inputType.startsWith("insert")) return;
      const text = event.data ?? event.dataTransfer?.getData("text") ?? "";
      const separators = text.match(/[.,]/g)?.length ?? 0;
      if (!/^[\d.,]*$/.test(text) || separators > 1 || (separators && /[.,]/.test(input.value))) return event.preventDefault();
      if (!text.includes(",")) return;
      // Часть экранных клавиатур отменить ввод не даёт — тогда меняем запятую сразу после него, до v-model
      if (!event.cancelable) {
        return input.addEventListener("input", () => (input.value = input.value.replace(",", ".")), { once: true, capture: true });
      }
      event.preventDefault();
      // execCommand, а не input.value: сохраняет курсор и Ctrl+Z, работает и в type="number"
      document.execCommand("insertText", false, text.replace(",", "."));
    });
  },
};
