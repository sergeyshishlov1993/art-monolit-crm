<script setup lang="ts">
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogFooter } from "@/components/ui/alert-dialog";
import DialogHead from "@/components/base/DialogHead.vue";
import { Trash2 } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { confirmState } from "@/services/confirm";

// Обычная кнопка, не AlertDialogAction: тот сначала закрывает окно (confirmState = null), и onOk уже не находился
const ok = () => {
  confirmState.value?.onOk();
  confirmState.value = null;
};
</script>

<template>
  <AlertDialog :open="!!confirmState" @update:open="(open) => !open && (confirmState = null)">
    <AlertDialogContent>
      <DialogHead :icon="Trash2" :title="confirmState?.title ?? $t('Удаление')" :description="confirmState?.message" danger />
      <AlertDialogFooter>
        <AlertDialogCancel>{{ $t("Отмена") }}</AlertDialogCancel>
        <Button variant="destructive" @click="ok">{{ confirmState?.okLabel ?? $t("Удалить") }}</Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
