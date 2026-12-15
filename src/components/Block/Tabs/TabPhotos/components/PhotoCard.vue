<template>
  <div class="bg-secondary/50 flex flex-col gap-4 rounded-xl border p-3 sm:flex-row">
    <div class="relative grid w-full shrink-0 place-items-center sm:w-[200px]">
      <img
        v-if="props.url && !isPsd"
        :src="props.url"
        :alt="$t('Фото')"
        class="max-w-[200px] rounded-lg object-cover transition-[transform,opacity]"
        :class="props.isLoading || props.error ? 'opacity-50' : 'cursor-zoom-in hover:scale-105'"
        @click="!props.isLoading && !props.error && (showImage = true)"
      />
      <Loader2 v-else-if="props.isLoading" class="text-muted-foreground size-10 animate-spin" :aria-label="$t('Загрузка')" />
      <!-- PSD браузер не показывает — только скачать -->
      <div v-else-if="isPsd" class="flex flex-col items-center gap-2 py-4">
        <Document class="text-muted-foreground size-12" />
        <span class="text-sm font-medium">{{ $t("Файл PSD") }}</span>
        <Button variant="outline" size="sm" as-child>
          <a :href="props.url" download><FileDown />{{ $t("Скачать") }}</a>
        </Button>
      </div>

      <!-- загрузка: процент и полоса прогресса поверх превью -->
      <div v-if="props.isLoading && props.progress !== undefined" class="absolute inset-x-3 bottom-3 flex flex-col gap-1">
        <span class="self-center rounded-md bg-black/60 px-2 py-0.5 text-xs font-medium text-white tabular-nums">
          {{ Math.round(props.progress * 100) }}%
        </span>
        <div
          class="h-2 overflow-hidden rounded-full bg-black/40"
          role="progressbar"
          :aria-label="$t('Загрузка фото')"
          :aria-valuenow="Math.round(props.progress * 100)"
        >
          <div class="bg-success h-full rounded-full transition-[width] duration-200" :style="{ width: `${Math.max(props.progress, 0.04) * 100}%` }" />
        </div>
      </div>
      <span v-if="props.error" class="bg-destructive absolute inset-x-3 bottom-3 rounded-md px-2 py-1 text-center text-xs font-medium text-white">
        {{ $t("Не загрузилось") }}
      </span>
    </div>

    <div class="flex flex-1 flex-col gap-1.5">
      <Label :for="`photo-${props.id}`">{{ $t("Описание") }}</Label>
      <Textarea
        :id="`photo-${props.id}`"
        v-model="description"
        :placeholder="$t('Введите текст для описание тут...')"
        maxlength="500"
        :readonly="!props.canWrite"
        :disabled="props.isLoading || props.error"
        class="min-h-24"
      />
    </div>

    <div v-if="props.canWrite">
      <IconButton :icon="Trash2" :label="$t('Удалить')" danger @click="confirmDelete($t('Удалить фото?'), () => removeItem(props.url, props.fileKey))" />
    </div>

    <Dialog v-model:open="showImage">
      <DialogContent class="w-auto max-w-[95vw] sm:max-w-[95vw]">
        <DialogHead :icon="Gallery" :title="$t('Фото')" :description="description || undefined" />
        <img :src="props.url" :alt="$t('Фото')" class="max-h-[78vh] max-w-full rounded-xl" />
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { useRoute } from "vue-router";
import { Document, FileDown, Gallery, Loader2, Trash2 } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import DialogHead from "@/components/base/DialogHead.vue";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import IconButton from "@/components/base/IconButton.vue";
import { confirmDelete } from "@/services/confirm";
import { useOrders } from "@/stores/Orders";

import { computed, ref, watch } from "vue";
const route = useRoute();

const props = defineProps<{
  id?: string;
  url?: string;
  fileKey?: string;
  canWrite?: boolean;
  isLoading?: boolean;
  progress?: number; // 0..1, пока файл грузится
  error?: boolean; // загрузка не удалась — карточку можно только убрать
  description?: string;
}>();
const emit = defineEmits<{
  enter: [value: string | undefined, id: string | undefined];
  remove: [id: string | undefined];
}>();

const store = useOrders();

const isOrderCreated = ref(route.query.isCreated === "false");

const description = ref(props.description);
const showImage = ref(false);
const isPsd = computed(() => /\.psd$/i.test(props.url ?? ""));

watch(description, (newValue) => {
  emit("enter", newValue, props.id);
});

const removeItem = async (id: string | undefined, key: string | undefined) => {
  emit("remove", props.id);

  if (props.isLoading || props.error) return; // файл ещё не в S3 — удалять там нечего
  if (!isOrderCreated.value) {
    await store.removeFromS3(key!); // у новых загрузок key есть; у фото с бэка его нет — уйдёт undefined, как и раньше
  }
};
</script>
