import { ref } from "vue";

// Тема по умолчанию тёмная; выбор пользователя хранится в localStorage. Класс .dark на <html> — для Tailwind/shadcn.
export const isDark = ref(localStorage.getItem("theme") !== "light");

const apply = () => document.documentElement.classList.toggle("dark", isDark.value);

export const initTheme = apply;
export const toggleTheme = () => {
  isDark.value = !isDark.value;
  localStorage.setItem("theme", isDark.value ? "dark" : "light");
  apply();
};
