<script setup lang="ts">
import { computed, onUnmounted, ref } from "vue";
import { toast } from "vue-sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import DialogHead from "@/components/base/DialogHead.vue";
import { ExternalLink, LinkIcon, Loader2, Trash2 } from "@/lib/icons";
import AccessoryPicker from "@/components/Block/Mockup/AccessoryPicker.vue";
import { fetchDrafts, uploadDraftPhoto } from "@/services/mockupDrafts";
import type { DraftListItem, SiteAccessory } from "@/services/mockupDrafts";
import { fetchOffer, offerLink, publishOffer, removeOfferPhoto } from "@/services/offers";
import type { OfferState } from "@/services/offers";
import { confirmDelete } from "@/services/confirm";
import { renderMockupImage } from "@/utils/mockup";
import { formatUAH } from "@/utils/money";

// «Предложение клиенту»: менеджер отмечает картинки и отправляет ссылку. Клиент видит снимок сохранённого просчёта,
// правки просчёта попадут к нему только по «Обновить предложение».
defineOptions({ inheritAttrs: false });
const props = defineProps<{ preOrderId: string }>();

const open = ref(false);
const loading = ref(false);
const sending = ref(false);
const offer = ref<OfferState | null>(null);
const drafts = ref<DraftListItem[]>([]);
const previews = ref<Record<string, string>>({});
const accessories = ref<SiteAccessory[]>([]);
const hidden = ref(new Set<string>()); // снятые галочки: "product", id макета, ключ фото

const freePreviews = () => {
  Object.values(previews.value).forEach(URL.revokeObjectURL);
  previews.value = {};
};
onUnmounted(freePreviews);

const link = computed(() => (offer.value?.token ? offerLink(offer.value.token) : ""));
const changed = computed(() => offer.value?.publishedTotal != null && offer.value.publishedTotal !== offer.value.total);
const formatDate = (value: string) =>
  new Date(value).toLocaleString("ru", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

// Картинки предложения одним списком: памятник с сайта, макеты, ИИ-фото.
const pictures = computed(() => [
  ...(offer.value?.product ? [{ id: "product", label: "Памятник с сайта", src: offer.value.product.imageUrl, removable: false }] : []),
  ...drafts.value.map((d) => ({ id: d.id, label: `Макет «${d.name}»`, src: previews.value[d.id], removable: false })),
  ...(offer.value?.photos ?? []).map((p, i) => ({ id: p.key, label: `ИИ-фото ${i + 1}`, src: p.url, removable: true })),
]);
const shown = (id: string) => !hidden.value.has(id);
const toggle = (id: string, show: boolean) => (show ? hidden.value.delete(id) : hidden.value.add(id));

async function show() {
  open.value = true;
  loading.value = true;
  offer.value = null;
  drafts.value = [];
  hidden.value = new Set();
  freePreviews();
  try {
    [offer.value, drafts.value] = await Promise.all([fetchOffer(props.preOrderId), fetchDrafts({ preOrderId: props.preOrderId })]);
    accessories.value = offer.value.accessories;
  } catch (error) {
    console.error("Ошибка загрузки предложения:", error);
    open.value = false; // текст ошибки API показывает общий перехватчик axios
    return;
  } finally {
    loading.value = false;
  }
  for (const d of drafts.value) {
    try {
      previews.value[d.id] = URL.createObjectURL(await renderMockupImage(d.data!, { pxPerScale: 1 }));
    } catch (error) {
      console.error("Ошибка превью макета:", error);
    }
  }
}

const copy = () =>
  navigator.clipboard.writeText(link.value).then(
    () => toast.success("Ссылка скопирована — отправьте клиенту", { description: link.value }),
    () => toast.info("Скопируйте ссылку для клиента", { description: link.value, duration: 15000 }),
  );

async function send() {
  sending.value = true;
  try {
    const mockups: string[] = [];
    for (const d of drafts.value.filter((x) => shown(x.id))) {
      mockups.push((await uploadDraftPhoto(await renderMockupImage(d.data!, { type: "image/jpeg" }))).key);
    }
    offer.value = await publishOffer(props.preOrderId, {
      product: shown("product"),
      mockups,
      photos: offer.value!.photos.map((p) => p.key).filter(shown),
      accessories: accessories.value,
    });
    await copy();
  } catch (error) {
    console.error("Ошибка отправки предложения:", error);
    toast.error("Не удалось подготовить предложение");
  } finally {
    sending.value = false;
  }
}

const removePhoto = (key: string) =>
  confirmDelete("Удалить это ИИ-фото из предложения?", async () => {
    try {
      offer.value = await removeOfferPhoto(props.preOrderId, key);
    } catch (error) {
      console.error("Ошибка удаления фото:", error);
    }
  });
</script>

<template>
  <Button v-bind="$attrs" variant="outline" @click="show"><LinkIcon />Предложение клиенту</Button>

  <Dialog v-model:open="open">
    <DialogContent class="max-h-[92vh] overflow-y-auto sm:max-w-lg">
      <DialogHead :icon="LinkIcon" title="Предложение клиенту" description="Страница по ссылке: картинки, таблица цен и итог." />

      <p v-if="loading" class="text-muted-foreground flex items-center gap-2 text-sm"><Loader2 class="size-5 animate-spin" />Загрузка…</p>

      <template v-else-if="offer">
        <ul v-if="pictures.length" class="flex flex-col gap-2">
          <li v-for="p in pictures" :key="p.id" class="flex items-center gap-3 rounded-xl border p-2">
            <label class="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-sm">
              <Checkbox :model-value="shown(p.id)" :disabled="sending" @update:model-value="(v) => toggle(p.id, v === true)" />
              <img v-if="p.src" :src="p.src" alt="" class="size-14 shrink-0 rounded-lg object-contain" />
              <span v-else class="bg-muted size-14 shrink-0 rounded-lg" aria-hidden="true" />
              <span class="truncate">{{ p.label }}</span>
            </label>
            <Button v-if="p.removable" variant="ghost" size="icon" class="text-destructive" :disabled="sending" :aria-label="`Удалить: ${p.label}`" @click="removePhoto(p.id)">
              <Trash2 />
            </Button>
          </li>
        </ul>
        <p v-else class="text-muted-foreground text-sm">Картинок пока нет — клиент увидит только таблицу цен.</p>
        <p v-if="!drafts.length" class="text-muted-foreground text-xs">Макет из конструктора появится здесь, если собрать его в просчёте: вкладка «Предварительный макет».</p>
        <p v-if="!offer.photos.length" class="text-muted-foreground text-xs">
          ИИ-фото добавляется в просчёте: вкладка с макетом → «ИИ-фото на месте» → «Добавить в предложение».
        </p>

        <AccessoryPicker v-model="accessories" :max="20" :disabled="sending" />

        <div class="flex items-baseline justify-between border-t pt-3">
          <span class="text-muted-foreground text-sm">Сумма сохранённого просчёта</span>
          <span class="text-success text-lg font-semibold tabular-nums">{{ formatUAH(offer.total) }}</span>
        </div>

        <div v-if="offer.token" class="bg-muted flex flex-col gap-2 rounded-xl border p-3 text-sm">
          <p>
            Отправлено {{ formatDate(offer.publishedAt!) }} ·
            {{ offer.openedAt ? `клиент открыл ${formatDate(offer.openedAt)}` : "клиент ещё не открывал" }}
          </p>
          <p v-if="changed" class="text-warning">Просчёт изменился: клиент видит {{ formatUAH(offer.publishedTotal) }}. Обновите предложение.</p>
          <div class="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" @click="copy"><LinkIcon />Скопировать</Button>
            <Button variant="outline" size="sm" as="a" :href="link" target="_blank" rel="noopener"><ExternalLink />Открыть</Button>
          </div>
        </div>

        <Button :disabled="sending" @click="send">
          <Loader2 v-if="sending" class="animate-spin" /><LinkIcon v-else />
          {{ sending ? "Готовим…" : offer.token ? "Обновить предложение" : "Создать и скопировать ссылку" }}
        </Button>
      </template>
    </DialogContent>
  </Dialog>
</template>
