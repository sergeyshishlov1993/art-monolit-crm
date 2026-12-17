<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { FileDown, Gallery, Loader2, MagicStick, Plus, Trash2, Undo } from "@/lib/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import DialogHead from "@/components/base/DialogHead.vue";
import MockupVisualize from "@/components/Block/Mockup/MockupVisualize.vue";
import SiteThumb from "@/components/base/SiteThumb.vue";
import { fetchDrafts, ofVariants } from "@/services/mockupDrafts";
import { fetchOffer } from "@/services/offers";
import type { OfferState } from "@/services/offers";
import type { DraftListItem } from "@/services/mockupDrafts";
import { downloadBlob, renderMockupImage } from "@/utils/mockup";
import { dateLocale, tr } from "@/i18n";

// Предварительный макет: менеджер собирает его в конструкторе из просчёта,
// дизайнер видит в заказе, перенесённом из этого просчёта, — смотрит и скачивает.
// canBuild: просчёт можно сохранить — «Собрать макет» и «Открыть в конструкторе» сначала сохраняют его (build).
// variant: открытый вариант просчёта; variants: варианты, вошедшие в заказ (null — все).
// removed: отмечены на удаление, удалит «Сохранить» в просчёте.
// product: памятник из заявки с сайта — миниатюра, из чего собирать макет.
const props = defineProps<{ preOrderId?: string | null; editable?: boolean; canBuild?: boolean; variant?: number; variants?: number[] | null; removed?: string[]; product?: { name: string; imageUrl: string } | null }>();
const emit = defineEmits<{ build: [draft?: string]; toggleRemove: [id: string] }>();

const drafts = ref<DraftListItem[]>([]);
const previews = ref<Record<string, string>>({});
const loading = ref(false);
const opened = ref<{ title: string; src: string } | null>(null); // картинка крупно
const aiPhotos = ref<OfferState["photos"]>([]); // ИИ-фото, добавленные в предложение
const ownPhotos = computed(() => aiPhotos.value.filter((p) => p.variant === (props.variant ?? 1)));
const isRemoved = (id: string) => !!props.removed?.includes(id);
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
      drafts.value = ofVariants(await fetchDrafts({ preOrderId }), props.variant ? [props.variant] : props.variants);
      freePreviews();
      previews.value = {};
      for (const d of drafts.value) {
        const blob = await renderMockupImage(d.data!, { pxPerScale: 1 });
        previews.value[d.id] = URL.createObjectURL(blob);
      }
    } catch (error) {
      console.error("Ошибка загрузки предварительного макета:", error);
      toast.error(tr("Не удалось загрузить предварительный макет"));
    } finally {
      loading.value = false;
    }
  },
  { immediate: true },
);

const downloading = ref<string | null>(null);
async function downloadPng(d: DraftListItem) {
  downloading.value = d.id;
  try {
    downloadBlob(await renderMockupImage(d.data!), tr("макет-{0}.png", [d.name]));
  } catch (error) {
    console.error("Ошибка экспорта макета:", error);
    toast.error(tr("Не удалось собрать файл"));
  } finally {
    downloading.value = null;
  }
}

const dateOf = (d: DraftListItem) =>
  new Date(d.updatedAt).toLocaleString(dateLocale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
</script>

<template>
  <div class="touch-ui flex flex-col gap-4">
    <div v-if="props.product" class="flex items-center gap-3">
      <SiteThumb :image-url="props.product.imageUrl" :title="props.product.name" size="md" />
      <div class="text-sm">
        <p class="text-muted-foreground text-xs">{{ $t("Памятник из заявки") }}</p>
        <p class="font-medium">{{ props.product.name }}</p>
      </div>
    </div>
    <div v-if="!props.preOrderId && props.editable && props.canBuild" class="flex flex-col items-center gap-3 py-6 text-center">
      <p class="text-muted-foreground text-sm">{{ $t("Просчёт сохранится, и откроется конструктор.") }}</p>
      <Button variant="outline" @click="emit('build')"><Plus />{{ $t("Собрать макет") }}</Button>
    </div>
    <p v-else-if="!props.preOrderId" class="text-muted-foreground text-sm">
      {{ $t("Сохраните просчёт — после этого можно собрать предварительный макет.") }}
    </p>

    <template v-else>
      <Skeleton v-if="loading" class="h-64 rounded-xl" :aria-label="$t('Загружаем макет')" />
      <p v-else-if="!drafts.length" class="text-muted-foreground pt-6 text-center text-sm">
        {{ $t("Предварительного макета пока нет.") }}
      </p>

      <div
        v-for="d in drafts"
        :key="d.id"
        class="bg-secondary/50 flex flex-col gap-4 rounded-xl border p-3 sm:flex-row"
        :class="isRemoved(d.id) && '[&_img]:opacity-40'"
      >
        <button
          type="button"
          class="grid w-full shrink-0 place-items-center sm:w-[200px]"
          :disabled="!previews[d.id]"
          :aria-label="$t('Открыть макет {0}', [d.name])"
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
          <div class="flex items-start justify-between gap-2">
            <p class="min-w-0 font-medium break-words">{{ d.name }}</p>
            <template v-if="props.editable && d.mine">
              <Button v-if="isRemoved(d.id)" variant="outline" size="sm" class="-mt-1" @click="emit('toggleRemove', d.id)"><Undo />{{ $t("Вернуть") }}</Button>
              <Button v-else variant="ghost" size="sm" class="text-destructive hover:text-destructive -mt-1" @click="emit('toggleRemove', d.id)"><Trash2 />{{ $t("Удалить") }}</Button>
            </template>
          </div>
          <p class="text-muted-foreground text-xs">{{ d.author ? `${d.author} · ` : "" }}{{ dateOf(d) }}</p>
          <p v-if="isRemoved(d.id)" class="text-destructive text-sm" role="status">{{ $t("Удалится вместе с фото, когда нажмёте «Сохранить» в просчёте.") }}</p>
          <div v-else class="mt-auto flex flex-wrap gap-2">
            <Button variant="outline" size="sm" :disabled="downloading === d.id" @click="downloadPng(d)">
              <Loader2 v-if="downloading === d.id" class="animate-spin" /><FileDown v-else />{{ $t("Скачать PNG") }}
            </Button>
            <Button v-for="(p, i) in d.data?.photos ?? []" :key="p.id" variant="outline" size="sm" as-child>
              <a :href="p.url" target="_blank" rel="noopener"><Gallery />{{ $t("Фото") }} {{ i + 1 }}</a>
            </Button>
            <Button v-if="props.editable" variant="outline" size="sm" @click="visualizing = d">
              <MagicStick />{{ $t("ИИ-фото на месте") }}
            </Button>
            <Button v-if="props.editable && d.mine" size="sm" :disabled="!props.canBuild" @click="emit('build', d.id)">
              {{ $t("Открыть в конструкторе") }}
            </Button>
          </div>
        </div>
      </div>

      <Button v-if="props.editable && !loading" variant="outline" class="self-center" :disabled="!props.canBuild" @click="emit('build')"><Plus />{{ $t("Собрать макет") }}</Button>

      <div v-if="ownPhotos.length" class="flex flex-col gap-2">
        <p class="text-sm font-medium">{{ $t("ИИ-фото в предложении") }}</p>
        <div class="flex flex-wrap gap-3">
          <button
            v-for="(p, i) in ownPhotos"
            :key="p.key"
            type="button"
            class="cursor-zoom-in"
            :aria-label="$t('Открыть ИИ-фото {0}', [i + 1])"
            @click="opened = { title: $t('ИИ-фото {0}', [i + 1]), src: p.url }"
          >
            <img :src="p.url" alt="" class="h-[200px] w-[140px] rounded-lg border object-cover" loading="lazy" />
          </button>
        </div>
      </div>
    </template>

    <Dialog :open="!!opened" @update:open="(v) => !v && (opened = null)">
      <DialogContent class="w-auto max-w-[95vw] sm:max-w-[95vw]">
        <DialogHead :icon="Gallery" :title="opened?.title ?? $t('Макет')" />
        <img v-if="opened" :src="opened.src" :alt="opened.title" class="max-h-[78vh] max-w-full rounded-xl" />
      </DialogContent>
    </Dialog>
    <Dialog :open="!!visualizing" @update:open="(v) => !v && (visualizing = null)">
      <DialogContent class="top-[4vh] max-h-[92vh] translate-y-0 overflow-y-auto pb-0 sm:max-w-3xl">
        <DialogHead :icon="MagicStick" :title="$t('ИИ-фото · {0}', [visualizing?.name ?? ''])" />
        <MockupVisualize
          v-if="visualizing?.data"
          :mockup="visualizing.data"
          :pre-order-id="props.preOrderId"
          :variant="props.variant"
          @offered="aiPhotos = $event"
          @close="visualizing = null"
        />
      </DialogContent>
    </Dialog>
  </div>
</template>
