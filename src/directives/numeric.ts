import type { Directive } from "vue";

// v-numeric — в поле можно ввести только число: цифры и одну точку. Ловит набор, вставку и перетаскивание
// (keypress вставку не ловил, поэтому буквы пролезали). v-numeric="false" — поле обычное (колонка «Название» в таблицах).
export const numeric: Directive<HTMLElement, boolean | undefined> = {
  created(el, binding) {
    const input = el instanceof HTMLInputElement ? el : el.querySelector("input");
    input?.addEventListener("beforeinput", (event) => {
      if (binding.value === false || !event.inputType.startsWith("insert")) return;
      const text = event.data ?? event.dataTransfer?.getData("text") ?? "";
      const dot = text.includes(".") && input.value.includes(".");
      if (!/^[\d.]*$/.test(text) || dot) event.preventDefault();
    });
  },
};
