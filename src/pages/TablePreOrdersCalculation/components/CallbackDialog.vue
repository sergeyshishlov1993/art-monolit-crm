<script setup lang="ts">
import { ref, watch } from "vue";
import axios from "axios";
import { toast } from "vue-sonner";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DialogHead from "@/components/base/DialogHead.vue";
import { Loader2, PhoneCalling } from "@/lib/icons";
import { ApiUrl } from "@/services/api";
import type { PreOrder } from "@/types/api";
import { tr } from "@/i18n";

// «Перезвонить»: в назначенное время автору просчёта придёт уведомление в колокольчик.
const props = defineProps<{ row: PreOrder | null }>();
const emit = defineEmits<{ close: []; saved: [callbackAt: string | null] }>();

const at = ref(""); // datetime-local: «2026-12-12T10:00» по местному времени
const busy = ref(false);
const pad = (n: number) => String(n).padStart(2, "0");
const local = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
// Быстрый выбор: через N дней в 10:00
const QUICK = [
  { label: tr("Завтра"), days: 1 },
  { label: tr("Через 3 дня"), days: 3 },
  { label: tr("Через неделю"), days: 7 },
];
const inDays = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(10, 0, 0, 0);
  at.value = local(d);
};

watch(
  () => props.row,
  (row) => {
    if (!row) return;
    if (row.callbackAt) at.value = local(new Date(row.callbackAt));
    else inDays(1);
  },
  { immediate: true },
);

async function save(clear = false) {
  if (!clear && !at.value) return toast.error(tr("Выберите дату"));
  busy.value = true;
  try {
    const body = { at: clear ? null : new Date(at.value).toISOString() };
    const { data } = await axios.put<{ callbackAt: string | null }>(`${ApiUrl}/pre-orders/callback/${props.row!.id}`, body);
    emit("saved", data.callbackAt);
    toast.success(clear ? tr("Напоминание убрано") : tr("Напомним в колокольчике"));
    emit("close");
  } catch {
    // текст ошибки показывает общий перехватчик axios
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <Dialog :open="!!row" @update:open="(open) => !open && emit('close')">
    <DialogContent class="sm:max-w-md">
      <DialogHead :icon="PhoneCalling" :title="$t('Перезвонить клиенту')" :description="row?.name || $t('Просчёт')" />
      <div class="btn-row flex flex-wrap gap-2">
        <Button v-for="q in QUICK" :key="q.days" type="button" size="sm" variant="secondary" @click="inDays(q.days)">{{ q.label }}</Button>
      </div>
      <Input v-model="at" type="datetime-local" class="dark:[color-scheme:dark]" :aria-label="$t('Когда напомнить')" />
      <DialogFooter class="gap-2">
        <Button v-if="row?.callbackAt" variant="ghost" :disabled="busy" @click="save(true)">{{ $t("Убрать напоминание") }}</Button>
        <Button :disabled="busy" @click="save()"><Loader2 v-if="busy" class="animate-spin" />{{ $t("Напомнить") }}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
