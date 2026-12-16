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
import { runBulk } from "@/utils/bulk";
import { tr } from "@/i18n";

// «Отказ» по просчёту: причина из списка (правится в «Настройках») + комментарий. Можно снять.
type RejectFields = Pick<PreOrder, "rejectedAt" | "rejectReason" | "rejectComment">;
// Просчётов может быть несколько — причина одна на все.
const props = defineProps<{ rows: PreOrder[] }>();
const emit = defineEmits<{ close: []; saved: [row: PreOrder, fields: RejectFields] }>();

const reasons = ref<string[]>([]);
const reason = ref("");
const comment = ref("");
const busy = ref(false);
const loading = ref(false);

watch(
  () => props.rows,
  async (rows) => {
    if (!rows.length) return;
    reason.value = (rows.length === 1 && rows[0].rejectReason) || "";
    comment.value = (rows.length === 1 && rows[0].rejectComment) || "";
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
    const failed = await runBulk(
      props.rows,
      async (row) => emit("saved", row, (await axios.put<RejectFields>(`${ApiUrl}/pre-orders/reject/${row.id}`, body)).data),
      clear ? tr("Отказ снят") : tr("Отказ записан")
    );
    if (!failed.length || props.rows.length > 1) emit("close");
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <Dialog :open="!!rows.length" @update:open="(open) => !open && !busy && emit('close')">
    <DialogContent class="top-[10vh] translate-y-0 sm:max-w-md">
      <DialogHead :icon="CloseCircle" :title="$t('Отказ по просчёту')" :description="rows.length > 1 ? $t('Отмечено просчётов: {0}', [rows.length]) : rows[0]?.name || $t('Просчёт')" danger />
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
        <Button v-if="rows.length === 1 && rows[0].rejectedAt" variant="ghost" :disabled="busy" @click="save(true)">{{ $t("Снять отказ") }}</Button>
        <Button variant="destructive" :disabled="busy" @click="save()"><Loader2 v-if="busy" class="animate-spin" />{{ $t("Записать отказ") }}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
