import { Dark } from "quasar";

// Тема по умолчанию тёмная; выбор пользователя хранится в localStorage.
export const initTheme = () => Dark.set(localStorage.getItem("theme") !== "light");
export const toggleTheme = () => {
  Dark.toggle();
  localStorage.setItem("theme", Dark.isActive ? "dark" : "light");
};
