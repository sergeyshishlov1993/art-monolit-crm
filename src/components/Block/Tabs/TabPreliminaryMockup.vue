<script setup lang="ts">
import { onUnmounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { toast } from "vue-sonner";
import { FileDown, Gallery, Loader2, MagicStick, Plus, Trash2 } from "@/lib/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import DialogHead from "@/components/base/DialogHead.vue";
import MockupVisualize from "@/components/Block/Mockup/MockupVisualize.vue";
import SiteThumb from "@/components/base/SiteThumb.vue";
import { deleteDraft, fetchDrafts } from "@/services/mockupDrafts";
import { fetchOffer } from "@/services/offers";
import type { OfferState } from "@/services/offers";
import { confirmDelete } from "@/services/confirm";
import type { DraftListItem } from "@/services/mockupDrafts";
import { downloadBlob, renderMockupImage } from "@/utils/mockup";

// Предварительный макет: менеджер собирает его в конструкторе из просчёта,
// дизайнер видит в заказе, перенесённом из этого просчёта, — смотрит и скачивает.
// canBuild: новый просчёт — «Собрать макет» сначала сохраняет его (build).
// product: памятник из заявки с сайта — миниатюра, из чего собирать макет.
const props = defineProps<{ preOrderId?: string | null; editable?: boolean; canBuild?: boolean; product?: { name: string; imageUrl: string } | null }>();
const emit = defineEmits<{ build: [] }>();

const router = useRouter();
const drafts = ref<DraftListItem[]>([]);
const previews = ref<Record<string, string>>({});
const loading = ref(false);
const opened = ref<{ title: string; src: string } | null>(null); // картинка крупно
const aiPhotos = ref<OfferState["photos"]>([]); // ИИ-фото, добавленные в предложение
const visualizing = ref<DraftListItem | null>(null); // ИИ-фото на кладбище — только в просчёте

const freePreviews = () => Object.values(previews.value).forEach(URL.revokeObjectURL);
onUnmounted(freePreviews);

watch(
  () => props.preOrderId,
  async (preOrderId) => {
    if (!preOrderId) return;
    loading.value = true;
    if (props.editable) {
      fetchOffer(preOrderId)
        .then((offer) => (aiPhotos.value = offer.photos))
        .catch((error) => console.error("Ошибка загрузки ИИ-фото:", error));
    }
    try {
      drafts.value = await fetchDrafts({ preOrderId });
      freePreviews();
      previews.value = {};
      for (const d of drafts.value) {
        const blob = await renderMockupImage(d.data!, { pxPerScale: 1 });
        previews.value[d.id] = URL.createObjectURL(blob);
      }
    } catch (error) {
      console.error("Ошибка загрузки предварительного макета:", error);
      toast.error("Не удалось загрузить предварительный макет");
    } finally {
      loading.value = false;
    }
  },
  { immediate: true },
);

const openConstructor = (draft?: string) =>
  router.push({ name: "constructor", query: { preOrderId: props.preOrderId!, ...(draft && { draft }) } });

const downloading = ref<string | null>(null);
async function downloadPng(d: DraftListItem) {
  downloading.value = d.id;
  try {
    downloadBlob(await renderMockupImage(d.data!), `макет-${d.name}.png`);
  } catch (error) {
    console.error("Ошибка экспорта макета:", error);
    toast.error("Не удалось собрать файл");
  } finally {
    downloading.value = null;
  }
}

// Удаляет черновик вместе с его фото в S3.
function remove(d: DraftListItem) {
  confirmDelete(`Удалить предварительный макет «${d.name}»?`, async () => {
    try {
      await deleteDraft(d.id);
      drafts.value = drafts.value.filter((x) => x.id !== d.id);
      URL.revokeObjectURL(previews.value[d.id]);
      delete previews.value[d.id];
    } catch (error) {
      console.error("Ошибка удаления макета:", error);
      toast.error("Не удалось удалить макет");
    }
  });
}

const dateOf = (d: DraftListItem) =>
  new Date(d.updatedAt).toLocaleString("ru", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
</script>

<template>
  <div class="flex flex-col gap-4">
    <div v-if="props.product" class="flex items-center gap-3">
      <SiteThumb :image-url="props.product.imageUrl" :title="props.product.name" size="md" />
      <div class="text-sm">
        <p class="text-muted-foreground text-xs">Памятник из заявки</p>
        <p class="font-medium">{{ props.product.name }}</p>
      </div>
    </div>
    <div v-if="!props.preOrderId && props.editable && props.canBuild" class="flex flex-col items-center gap-3 py-6 text-center">
      <p class="text-muted-foreground text-sm">Просчёт сохранится, и откроется конструктор.</p>
      <Button variant="outline" @click="emit('build')"><Plus />Собрать макет</Button>
    </div>
    <p v-else-if="!props.preOrderId" class="text-muted-foreground text-sm">
      Сохраните просчёт — после этого можно собрать предварительный макет.
    </p>

    <template v-else>
      <Skeleton v-if="loading" class="h-64 rounded-xl" aria-label="Загружаем макет" />
      <p v-else-if="!drafts.length" class="text-muted-foreground pt-6 text-center text-sm">
        Предварительного макета пока нет.
      </p>

      <div
        v-for="d in drafts"
        :key="d.id"
        class="bg-secondary/50 flex flex-col gap-4 rounded-xl border p-3 sm:flex-row"
      >
        <button
          type="button"
          class="grid w-full shrink-0 place-items-center sm:w-[200px]"
          :disabled="!previews[d.id]"
          :aria-label="`Открыть макет ${d.name}`"
          @click="opened = { title: d.name, src: previews[d.id] }"
        >
          <img
            v-if="previews[d.id]"
            :src="previews[d.id]"
            alt=""
            class="max-h-[260px] max-w-[200px] cursor-zoom-in rounded-lg"
          />
          <Loader2 v-else class="text-muted-foreground size-8" />
        </button>

        <div class="flex min-w-0 flex-1 flex-col gap-2">
          <p class="font-medium">{{ d.name }}</p>
          <p class="text-muted-foreground text-xs">{{ d.author ? `${d.author} · ` : "" }}{{ dateOf(d) }}</p>
          <div class="mt-auto flex flex-wrap gap-2">
            <Button variant="outline" size="sm" :disabled="downloading === d.id" @click="downloadPng(d)">
              <Loader2 v-if="downloading === d.id" class="animate-spin" /><FileDown v-else />Скачать PNG
            </Button>
            <Button v-for="(p, i) in d.data?.photos ?? []" :key="p.id" variant="outline" size="sm" as-child>
              <a :href="p.url" target="_blank" rel="noopener"><Gallery />Фото {{ i + 1 }}</a>
            </Button>
            <Button v-if="props.editable" variant="outline" size="sm" @click="visualizing = d">
              <MagicStick />ИИ-фото на месте
            </Button>
            <Button v-if="props.editable && d.mine" size="sm" @click="openConstructor(d.id)">
              Открыть в конструкторе
            </Button>
            <Button v-if="props.editable && d.mine" variant="ghost" size="sm" class="text-destructive" @click="remove(d)">
              <Trash2 />Удалить
            </Button>
          </div>
        </div>
      </div>

      <Button v-if="props.editable && !loading" variant="outline" class="self-center" @click="openConstructor()"><Plus />Собрать макет</Button>

      <div v-if="aiPhotos.length" class="flex flex-col gap-2">
        <p class="text-sm font-medium">ИИ-фото в предложении</p>
        <div class="flex flex-wrap gap-3">
          <button
            v-for="(p, i) in aiPhotos"
            :key="p.key"
            type="button"
            class="cursor-zoom-in"
            :aria-label="`Открыть ИИ-фото ${i + 1}`"
            @click="opened = { title: `ИИ-фото ${i + 1}`, src: p.url }"
          >
            <img :src="p.url" alt="" class="h-[200px] w-[140px] rounded-lg border object-cover" loading="lazy" />
          </button>
        </div>
      </div>
    </template>

    <Dialog :open="!!opened" @update:open="(v) => !v && (opened = null)">
      <DialogContent class="w-auto max-w-[95vw] sm:max-w-[95vw]">
        <DialogHead :icon="Gallery" :title="opened?.title ?? 'Макет'" />
        <img v-if="opened" :src="opened.src" :alt="opened.title" class="max-h-[78vh] max-w-full rounded-xl" />
      </DialogContent>
    </Dialog>
    <Dialog :open="!!visualizing" @update:open="(v) => !v && (visualizing = null)">
      <DialogContent class="top-[4vh] max-h-[92vh] translate-y-0 overflow-y-auto pb-0 sm:max-w-3xl">
        <DialogHead :icon="MagicStick" :title="`ИИ-фото · ${visualizing?.name ?? ''}`" />
        <MockupVisualize
          v-if="visualizing?.data"
          :mockup="visualizing.data"
          :pre-order-id="props.preOrderId"
          @offered="aiPhotos = $event"
          @close="visualizing = null"
        />
      </DialogContent>
    </Dialog>
  </div>
</template>
