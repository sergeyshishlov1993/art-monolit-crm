<template>
  <div :class="props.type">
    <div class="file-preview">
      <q-file
        v-if="props.canWrite"
        v-model="files"
        label="Выберите файлы"
        multiple
        accept="image/*"
        outlined
        dense
        clearable
        @update:model-value="onFileChange"
      >
        <template v-slot:prepend>
          <q-icon name="attach_file" />
        </template>
        <template v-slot:append>
          <q-icon
            name="close"
            @click.stop="clearPreviews"
            class="cursor-pointer"
          />
        </template>
      </q-file>

      <div v-if="previewUrls.length" class="preview-container">
        <PhotoCard
          v-for="file in previewUrls"
          :key="file.id"
          class="preview-item"
          :url="file.url"
          :fileKey="file.key"
          :id="file.id"
          :isLoading="file.isLoading"
          :description="(file.description as string | undefined)"
          :canWrite="props.canWrite"
          @remove="removeItem"
          @enter="enterDescription"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import type { PropType } from "vue";
import axios from "axios";
import type { AxiosError } from "axios";
import PhotoCard from "./PhotoCard.vue";
import { ApiUrl } from "@/services/api";
import type { OrderFormPhoto } from "@/stores/Orders";
import type { PhotoType } from "@/pages/TableCreateOrder/composables/useOrderManagement";
import type { S3PresignedUrlRequest, S3PresignedUrlResponse } from "@/types/api";

// объявление рантаймовое: из типа PhotoType компилятор не выводит String для type
const props = defineProps({
  rows: Array as PropType<OrderFormPhoto[]>,
  canWrite: Boolean,
  type: String as PropType<PhotoType>, // "carvings" | "artistic"
});

const emit = defineEmits<{ upload: [items: OrderFormPhoto[], type: PhotoType | undefined] }>();

// Фото в превью: из rows (с бэка — без isLoading) или новая загрузка
// В шаблоне description приводится к string | undefined: с бэка бывает null, проп String у PhotoCard его пропускает
type PreviewPhoto = OrderFormPhoto & { key?: string; isLoading?: boolean };
const files = ref<File[] | null>(null);
const previewUrls = ref<PreviewPhoto[]>([]);

const isLoading = ref(false);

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

const onFileChange = async (newFiles: File[] | null) => {
  if (!newFiles || newFiles.length === 0) return;

  const fileArray = Array.from(newFiles);

  for (const file of fileArray) {
    if (file.type.startsWith("image/")) {
      try {
        const uniqueFileName = `${Date.now()}-${file.name.replace(/\s/g, "_")}`;

        const response = await axios.post<S3PresignedUrlResponse>(`${ApiUrl}/api/s3-presigned-url`, {
          fileName: uniqueFileName,
        } satisfies S3PresignedUrlRequest);

        const { presignedUrl, fileUrl, fileKey } = response.data;

        await axios.put(presignedUrl, file, {
          headers: {
            "Content-Type": file.type,
          },
        });

        isLoading.value = true;

        const item = {
          id: crypto.randomUUID(),
          url: fileUrl,
          key: fileKey,
          description: "",
          type: props.type,
          isLoading: isLoading.value,
        };

        previewUrls.value.push(item);

        emit("upload", previewUrls.value, props.type);

        setTimeout(() => {
          const uploadedFile = previewUrls.value.find((f) => f.id === item.id);
          if (uploadedFile) {
            uploadedFile.isLoading = false;
          }
        }, 500);
      } catch (e) {
        const error = e as AxiosError; // в catch — ошибка axios
        console.error("Ошибка загрузки файла:", error);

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
  }
  files.value = null; // поле выбора пустое — загруженные видны в превью ниже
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

<style lang="scss" scoped>
.file-preview,
.preview-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
</style>
