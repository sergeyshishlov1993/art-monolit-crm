<script setup lang="ts">
import { ref, watch } from "vue";
import axios from "axios";
import { toast } from "vue-sonner";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import DialogHead from "@/components/base/DialogHead.vue";
import { CloseCircle, Loader2 } from "@/lib/icons";
import { ApiUrl } from "@/services/api";
import type { PreOrder } from "@/types/api";
import { tr } from "@/i18n";

// «Отказ» по просчёту: причина из списка (правится в «Настройках») + комментарий. Можно снять.
type RejectFields = Pick<PreOrder, "rejectedAt" | "rejectReason" | "rejectComment">;
const props = defineProps<{ row: PreOrder | null }>();
const emit = defineEmits<{ close: []; saved: [fields: RejectFields] }>();

const reasons = ref<string[]>([]);
const reason = ref("");
const comment = ref("");
const busy = ref(false);
const loading = ref(false);

watch(
  () => props.row,
  async (row) => {
    if (!row) return;
    reason.value = row.rejectReason ?? "";
    comment.value = row.rejectComment ?? "";
    if (reasons.value.length) return;
    loading.value = true;
    try {
      reasons.value = (await axios.get<{ reasons: string[] }>(`${ApiUrl}/pre-orders/reject-reasons`)).data.reasons;
    } catch {
      // текст ошибки показывает общий перехватчик axios
    } finally {
      loading.value = false;
    }
  },
  { immediate: true },
);

async function save(clear = false) {
  if (!clear && !reason.value) return toast.error(tr("Выберите причину"));
  busy.value = true;
  try {
    const body = clear ? { reason: "" } : { reason: reason.value, comment: comment.value };
    const { data } = await axios.put<RejectFields>(`${ApiUrl}/pre-orders/reject/${props.row!.id}`, body);
    emit("saved", data);
    toast.success(clear ? tr("Отказ снят") : tr("Отказ записан"));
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
    <DialogContent class="top-[10vh] translate-y-0 sm:max-w-md">
      <DialogHead :icon="CloseCircle" :title="$t('Отказ по просчёту')" :description="row?.name || $t('Просчёт')" danger />
      <fieldset class="flex flex-wrap gap-2">
        <legend class="text-muted-foreground mb-2 text-sm">{{ $t("Почему не купил") }}</legend>
        <template v-if="loading"><Skeleton v-for="i in 6" :key="i" class="h-8 w-28 rounded-lg" /></template>
        <Button
          v-for="r in reasons"
          :key="r"
          type="button"
          size="sm"
          :variant="reason === r ? 'default' : 'secondary'"
          :aria-pressed="reason === r"
          @click="reason = r"
        >
          {{ $td(r) }}
        </Button>
      </fieldset>
      <Textarea v-model="comment" maxlength="500" :placeholder="$t('Комментарий (необязательно)')" :aria-label="$t('Комментарий к отказу')" />
      <DialogFooter class="gap-2">
        <Button v-if="row?.rejectedAt" variant="ghost" :disabled="busy" @click="save(true)">{{ $t("Снять отказ") }}</Button>
        <Button variant="destructive" :disabled="busy" @click="save()"><Loader2 v-if="busy" class="animate-spin" />{{ $t("Записать отказ") }}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
