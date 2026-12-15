<template>
  <div :class="props.type">
    <div class="flex flex-col gap-4">
      <div v-if="props.canWrite" class="flex flex-wrap items-center justify-end gap-2">
        <input ref="fileInput" type="file" multiple :accept="accept" class="sr-only" tabindex="-1" @change="onFileChange" />
        <Button v-if="previewUrls.length" variant="ghost" class="text-muted-foreground" @click="clearPreviews">
          <X class="size-5" />{{ $t("Очистить превью") }}
        </Button>
        <Button variant="outline" :disabled="uploading" @click="fileInput?.click()">
          <template v-if="uploading"><Loader2 class="animate-spin" />{{ $t("Загрузка") }} {{ uploadPercent }}%</template>
          <template v-else><Paperclip />{{ $t("Выберите файлы") }}</template>
        </Button>
      </div>

      <div v-if="previewUrls.length || pending.length" class="flex flex-col gap-4">
        <PhotoCard
          v-for="file in previewUrls"
          :key="file.id"
          :url="file.url"
          :fileKey="file.key"
          :id="file.id"
          :isLoading="file.isLoading"
          :description="(file.description as string | undefined)"
          :canWrite="props.canWrite"
          @remove="removeItem"
          @enter="enterDescription"
        />
        <!-- выбранные файлы: превью сразу, прогресс загрузки, при ошибке — пометка -->
        <PhotoCard
          v-for="file in pending"
          :key="file.id"
          :id="file.id"
          :url="file.url"
          :isLoading="!file.error"
          :progress="file.progress"
          :error="file.error"
          :canWrite="props.canWrite"
          @remove="removePending"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { PropType } from "vue";
import type { AxiosError } from "axios";
import { toast } from "vue-sonner";
import { Loader2, Paperclip, X } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import PhotoCard from "./PhotoCard.vue";
import { uploadToS3 } from "@/services/upload";
import type { OrderFormPhoto } from "@/stores/Orders";
import type { PhotoType } from "@/pages/TableCreateOrder/composables/useOrderManagement";
import { tr } from "@/i18n";

// объявление рантаймовое: из типа PhotoType компилятор не выводит String для type
const props = defineProps({
  rows: Array as PropType<OrderFormPhoto[]>,
  canWrite: Boolean,
  type: String as PropType<PhotoType>, // "carvings" | "artistic" | "mockups" | "installed"
});

// Макет дизайнера — картинка или PSD; остальные вкладки — только картинки.
const accept = props.type === "mockups" ? "image/*,.psd" : "image/*";
const isPsd = (file: File) => file.name.toLowerCase().endsWith(".psd");
const allowed = (file: File) => (isPsd(file) ? props.type === "mockups" : file.type.startsWith("image/"));

const emit = defineEmits<{ upload: [items: OrderFormPhoto[], type: PhotoType | undefined] }>();

// Фото в превью: из rows (с бэка — без isLoading) или новая загрузка
// В шаблоне description приводится к string | undefined: с бэка бывает null, проп String у PhotoCard его пропускает
type PreviewPhoto = OrderFormPhoto & { key?: string; isLoading?: boolean };
const fileInput = ref<HTMLInputElement>();
const uploading = ref(false);
const previewUrls = ref<PreviewPhoto[]>([]);

// Файлы в загрузке или с ошибкой. В заказ (emit upload) уходят только загруженные — они переезжают в previewUrls
type PendingPhoto = { id: string; url: string; progress: number; error?: boolean };
const pending = ref<PendingPhoto[]>([]);
// Общий прогресс выбранных файлов — на кнопке
const uploadPercent = computed(() => {
  const loading = pending.value.filter((f) => !f.error);
  return loading.length ? Math.round((loading.reduce((sum, f) => sum + f.progress, 0) / loading.length) * 100) : 100;
});

const removePending = (id: string | undefined) => {
  const file = pending.value.find((f) => f.id === id);
  if (file) URL.revokeObjectURL(file.url);
  pending.value = pending.value.filter((f) => f.id !== id);
};

watch(
  () => props.rows,
  (newRows) => {
    // rows не обязательный, как и раньше — TabPhotos передаёт его всегда
    previewUrls.value = newRows!.map((file, index) => ({
      ...file,
      id: (file.id || index) as string, // id есть у фото с бэка и у загрузок (uuid); индекс — запасной вариант, как и раньше
    }));
  },
  { immediate: true }
);

const onFileChange = async () => {
  const newFiles = fileInput.value?.files;
  if (!newFiles || newFiles.length === 0) return;

  const fileArray = Array.from(newFiles).filter(allowed);
  // PSD браузер не покажет — превью нет, только прогресс
  const queued = fileArray.map((file) => ({ id: crypto.randomUUID(), url: isPsd(file) ? "" : URL.createObjectURL(file), progress: 0 }));
  pending.value.push(...queued);
  uploading.value = true;

  for (const [index, file] of fileArray.entries()) {
    const queuedItem = queued[index];
    const card = () => pending.value.find((f) => f.id === queuedItem.id); // реактивная копия; карточку могли уже удалить
    if (!card()) continue; // карточку убрали, пока ждала очереди
    try {
      const uniqueFileName = `${Date.now()}-${file.name.replace(/\s/g, "_")}`;

      const { url: fileUrl, key: fileKey } = await uploadToS3(file, uniqueFileName, (share) => {
        const item = card();
        if (item) item.progress = share;
      });

      if (!card()) continue; // карточку удалили во время загрузки — в заказ не добавляем
      removePending(queuedItem.id);

      previewUrls.value.push({
        id: queuedItem.id,
        url: fileUrl,
        key: fileKey,
        description: isPsd(file) ? file.name : "", // у PSD нет превью — по имени файла понятно, что это
        type: props.type,
      });

      emit("upload", previewUrls.value, props.type);
    } catch (e) {
      const error = e as AxiosError; // в catch — ошибка axios
      console.error("Ошибка загрузки файла:", error);
      const item = card();
      if (item) item.error = true;
      toast.error(tr("Не удалось загрузить «{0}»", [file.name]));

      if (error.response) {
        console.log("❌ Статус код:", error.response.status);
        console.log("📌 Заголовки ответа:", error.response.headers);
        console.log("📄 Ответ S3:", error.response.data);
      } else if (error.request) {
        console.log("⚠️ Нет ответа от сервера:", error.request);
      } else {
        console.log("🔴 Ошибка запроса:", error.message);
      }
    }
  }
  uploading.value = false;
  fileInput.value!.value = ""; // поле выбора пустое — загруженные видны в превью ниже
};

const clearPreviews = () => {
  previewUrls.value = [];
};

const enterDescription = (value: string | undefined, id: string | undefined) => {
  const idx = previewUrls.value.findIndex((el) => el.id === id);
  previewUrls.value[idx].description = value;

  emit("upload", previewUrls.value, props.type);
};

const removeItem = (id: string | undefined) => {
  previewUrls.value = previewUrls.value.filter((file) => file.id !== id);

  emit("upload", previewUrls.value, props.type);
};
</script>
