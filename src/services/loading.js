import { ref } from "vue";

// Сколько GET-запросов к API сейчас в полёте — для скелетонов в пустых таблицах.
export const pending = ref(0);
