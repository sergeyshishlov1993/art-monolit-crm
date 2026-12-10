import { ref } from "vue";

// Одно окно подтверждения на всё приложение (ConfirmDialog в MainLayout)
// title/okLabel — для подтверждения не удаления (по умолчанию «Удаление» / «Удалить»)
type ConfirmLabels = { title: string; okLabel: string };
export const confirmState = ref<({ message: string; onOk: () => void } & Partial<ConfirmLabels>) | null>(null);

export const confirmDelete = (message: string, onOk: () => void, labels?: ConfirmLabels) => {
  confirmState.value = { message, onOk, ...labels };
};
