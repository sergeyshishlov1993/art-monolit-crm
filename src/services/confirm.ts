import { Dialog } from "quasar";

export const confirmDelete = (message: string, onOk: () => void) =>
  Dialog.create({
    title: "Удаление",
    message,
    cancel: { label: "Отмена", flat: true, noCaps: true, color: "grey" },
    ok: { label: "Удалить", color: "negative", unelevated: true, noCaps: true },
    persistent: true,
  }).onOk(onOk);
