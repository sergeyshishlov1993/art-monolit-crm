<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useTemplateRef, watch } from "vue";
import { toast } from "vue-sonner";
import { BookmarkCircle, Check, ChevronLeft, Eye, FileDown, FullScreen, History, LinkIcon, Loader2, MagicStick, Plus, RefreshCw, Trash2, X } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import DialogHead from "@/components/base/DialogHead.vue";
import AccessoryPicker from "./AccessoryPicker.vue";
import {
  addJournal,
  deleteJournal,
  deletePrompt,
  fetchJournal,
  fetchPrompts,
  fetchVisualization,
  savePrompt,
  startVisualization,
  uploadDraftPhoto,
} from "@/services/mockupDrafts";
import type { JournalItem, QuickPrompt, SiteAccessory } from "@/services/mockupDrafts";
import { addOfferPhoto } from "@/services/offers";
import type { OfferState } from "@/services/offers";
import { confirmDelete } from "@/services/confirm";
import { downloadBlob, renderMockupImage } from "@/utils/mockup";
import type { Mockup } from "@/utils/mockup";
import { dateLocale, tr, trData } from "@/i18n";

// Визуализация памятника на кладбище через GPT — картинка для показа клиенту, не макет.
// Уходят: картинка макета, фото участка (если есть), выбранные аксессуары с сайта и пожелания.
// preOrderId: макет просчёта — фото можно добавить в предложение клиенту.
const props = defineProps<{ mockup: Mockup; preOrderId?: string | null; variant?: number }>();
const emit = defineEmits<{ offered: [photos: OfferState["photos"]]; close: [] }>();

const prompt = ref("");
const promptField = useTemplateRef<HTMLElement>("promptField");
const plot = ref<File | null>(null);
const accessories = ref<SiteAccessory[]>([]);

// Пример рядом с результатом — макет, из которого делается фото.
const example = ref("");
const showExample = (blob: Blob) => {
  URL.revokeObjectURL(example.value);
  example.value = URL.createObjectURL(blob);
};
onMounted(async () => {
  try {
    showExample(await renderMockupImage(props.mockup));
  } catch (error) {
    console.error("Ошибка превью макета:", error);
  }
});
onUnmounted(() => URL.revokeObjectURL(example.value));

// Шаблоны (с названием) заменяют описание целиком, быстрые фразы дописываются в него. Общие для всех.
const prompts = ref<QuickPrompt[]>([]);
const promptsLoading = ref(true);
const templates = computed(() => prompts.value.filter((p) => p.title));
const phrases = computed(() => prompts.value.filter((p) => !p.title));
onMounted(async () => {
  try {
    prompts.value = await fetchPrompts();
  } catch (error) {
    console.error("Ошибка загрузки быстрых фраз:", error);
  } finally {
    promptsLoading.value = false;
  }
});
const usePrompt = (text: string) =>
  (prompt.value = prompt.value.trim() ? `${prompt.value.trim().replace(/[,.]$/, "")}, ${text}` : text);
// Новая фраза — в своём поле; новый шаблон — название и текст (по умолчанию текущее описание).
const newPhrase = ref("");
const newTemplate = ref<{ title: string; text: string } | null>(null);
async function save(body: { text: string; title?: string }) {
  try {
    const saved = await savePrompt(body);
    if (!prompts.value.some((p) => p.id === saved.id)) prompts.value.push(saved);
    return true;
  } catch (error) {
    console.error("Ошибка сохранения фразы:", error);
    toast.error(tr("Не удалось сохранить"));
    return false;
  }
}
async function addPhrase() {
  const text = newPhrase.value.trim();
  if (text && (await save({ text }))) newPhrase.value = "";
}
async function addTemplate() {
  const title = newTemplate.value?.title.trim();
  const text = newTemplate.value?.text.trim();
  if (title && text && (await save({ title, text }))) newTemplate.value = null;
}
function forget(p: QuickPrompt) {
  confirmDelete(tr("Удалить {0} для всех?", [p.title ? tr("шаблон «{0}»", [p.title]) : tr("фразу «{0}»", [p.text])]), async () => {
    try {
      await deletePrompt(p.id);
      prompts.value = prompts.value.filter((x) => x.id !== p.id);
    } catch (error) {
      console.error("Ошибка удаления фразы:", error);
      toast.error(tr("Не удалось удалить фразу"));
    }
  });
}

const plotUrl = ref(""); // миниатюра выбранного фото
watch(plot, (file) => {
  URL.revokeObjectURL(plotUrl.value);
  plotUrl.value = file ? URL.createObjectURL(file) : "";
});
onUnmounted(() => URL.revokeObjectURL(plotUrl.value));
const onPlotInput = (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) plot.value = file; // окно выбора закрыли без файла — прежнее фото остаётся
  (e.target as HTMLInputElement).value = "";
};

const running = ref(false);
const seconds = ref(0);
const results = ref<string[]>([]); // варианты последней генерации
const result = ref<string | null>(null); // выбранный — его скачивают, сохраняют, добавляют в предложение
const count = ref(1);
const COUNTS = [1, 2, 4];
const big = computed(() => running.value || !!result.value);
let timer: ReturnType<typeof setInterval> | undefined;
let alive = true;
onUnmounted(() => {
  alive = false;
  clearInterval(timer);
});

const pair = useTemplateRef<HTMLElement>("pair");
let used: SiteAccessory[] = []; // аксессуары на готовом фото: выбор могли поменять после генерации
let usedPrompt = ""; // и описание, с которым оно сделано — для журнала
async function generate() {
  running.value = true;
  results.value = [];
  result.value = null;
  offeredBy.value = {};
  journaledBy.value = {};
  usedPrompt = prompt.value.trim();
  seconds.value = 0;
  timer = setInterval(() => seconds.value++, 1000);
  used = [...accessories.value];
  pair.value?.scrollIntoView({ behavior: "smooth", block: "start" });
  try {
    const image = await renderMockupImage(props.mockup);
    showExample(image);
    const mockupKey = (await uploadDraftPhoto(image)).key;
    const plotKey = plot.value ? (await uploadDraftPhoto(plot.value)).key : undefined;
    const id = await startVisualization({
      mockupKey,
      plotKey,
      accessories: used,
      prompt: prompt.value,
      count: count.value,
    });
    // Ждём до 8 минут (4 варианта рисуются дольше), спрашивая раз в 3 секунды.
    for (let i = 0; i < 160 && alive; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      const job = await fetchVisualization(id);
      if (job.status === "done") {
        results.value = job.images ?? [job.image!];
        return (result.value = results.value[0]);
      }
      if (job.status === "error") throw new Error(job.message);
    }
    if (alive) throw new Error(tr("Генерация не уложилась в 8 минут"));
  } catch (error) {
    console.error("Ошибка визуализации:", error);
    const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
    toast.error(trData(message) ?? (error as Error).message ?? tr("Не удалось сгенерировать"));
  } finally {
    running.value = false;
    clearInterval(timer);
  }
}

// Само ИИ-фото на сервере не хранится — сохраняем только то, что менеджер добавил в предложение или в журнал.
// Состояние кнопок — у каждого варианта своё.
type Step = "no" | "saving" | "yes";
const offeredBy = ref<Record<string, Step>>({});
const journaledBy = ref<Record<string, Step>>({});
const offered = computed<Step>(() => (result.value && offeredBy.value[result.value]) || "no");
const journaled = computed<Step>(() => (result.value && journaledBy.value[result.value]) || "no");
async function addToOffer() {
  const image = result.value!;
  offeredBy.value[image] = "saving";
  try {
    const { key } = await uploadDraftPhoto(await (await fetch(image)).blob());
    emit("offered", (await addOfferPhoto(props.preOrderId!, key, used, props.variant)).photos);
    offeredBy.value[image] = "yes";
    toast.success(tr("Фото добавлено в предложение клиенту"));
  } catch (error) {
    console.error("Ошибка добавления фото в предложение:", error);
    offeredBy.value[image] = "no"; // текст ошибки API показывает общий перехватчик axios
  }
}

// Журнал ИИ-фото — окно по кнопке у «Что сделать»: сохраняют кнопкой «В журнал», видят все.
// «Показать» — фото справа (скачать, в предложение), «Повторить» — описание и картинки с сайта в форму.
const journalOpen = ref(false);
const journal = ref<JournalItem[]>([]);
const journalMore = ref(false);
const journalLoading = ref(true);
async function loadJournal(before?: string) {
  journalLoading.value = true;
  try {
    const page = await fetchJournal(before);
    journal.value = before ? [...journal.value, ...page.items] : page.items;
    journalMore.value = page.more;
  } catch (error) {
    console.error("Ошибка загрузки журнала ИИ-фото:", error);
  } finally {
    journalLoading.value = false;
  }
}
onMounted(() => loadJournal());
async function saveToJournal() {
  const image = result.value!;
  journaledBy.value[image] = "saving";
  try {
    const { key } = await uploadDraftPhoto(await (await fetch(image)).blob(), undefined, "journal");
    journal.value.unshift(await addJournal({ fileKey: key, prompt: usedPrompt, accessories: used }));
    journaledBy.value[image] = "yes";
    toast.success(tr("Фото сохранено в журнал"));
  } catch (error) {
    console.error("Ошибка сохранения в журнал:", error);
    journaledBy.value[image] = "no"; // текст ошибки API показывает общий перехватчик axios
  }
}
function showFromJournal(item: JournalItem) {
  journalOpen.value = false;
  results.value = [item.url];
  result.value = item.url;
  used = [...item.accessories];
  usedPrompt = item.prompt;
  journaledBy.value = { [item.url]: "yes" };
  offeredBy.value = {};
  pair.value?.scrollIntoView({ behavior: "smooth", block: "start" });
}
function repeatFromJournal(item: JournalItem) {
  journalOpen.value = false;
  prompt.value = item.prompt;
  accessories.value = [...item.accessories];
  promptField.value?.scrollIntoView({ behavior: "smooth", block: "start" });
}
function forgetJournal(item: JournalItem) {
  confirmDelete(tr("Удалить фото из журнала для всех?"), async () => {
    try {
      await deleteJournal(item.id);
      journal.value = journal.value.filter((x) => x.id !== item.id);
    } catch (error) {
      console.error("Ошибка удаления из журнала:", error);
    }
  });
}
const journalDate = (iso: string) => new Date(iso).toLocaleDateString(dateLocale);

// Просмотр на весь экран: окно на всю страницу, закрыть — Esc, крестик или клик по фото.
const fullscreen = ref(false);

const download = async () =>
  downloadBlob(await (await fetch(result.value!)).blob(), tr("визуализация-{0}.png", [props.mockup.product.name]));
</script>

<template>
  <div class="touch-ui flex flex-col gap-5">
    <!-- Результат наверху: до первой генерации — компактно, потом во всю высоту -->
    <div ref="pair" class="flex scroll-mt-4 flex-col gap-2">
      <div class="grid grid-cols-2 gap-3 text-sm">
        <figure class="flex flex-col gap-2">
          <figcaption>{{ $t("Пример") }}</figcaption>
          <div class="bg-muted/40 grid place-items-center overflow-hidden rounded-xl" :class="big ? 'h-[45vh]' : 'h-40'">
            <img v-if="example" :src="example" :alt="$t('Макет памятника')" class="size-full min-h-0 object-contain" />
          </div>
        </figure>
        <figure class="flex flex-col gap-2">
          <figcaption>{{ $t("ИИ-фото") }}</figcaption>
          <div class="bg-muted/40 grid place-items-center overflow-hidden rounded-xl" :class="big ? 'h-[45vh]' : 'h-40'">
            <img
              v-if="result"
              :src="result"
              :alt="$t('Визуализация памятника на кладбище')"
              class="size-full min-h-0 cursor-zoom-in object-contain"
              @click="fullscreen = true"
            />
            <p v-else class="text-muted-foreground flex flex-col items-center gap-2 p-3 text-center text-xs">
              <Loader2 v-if="running" class="size-6 animate-spin" />
              {{ running ? (count > 1 ? $t("Рисуем {0} варианта, обычно 1–2 минуты", [count]) : $t("Обычно до минуты")) : $t("Здесь появится фото") }}
            </p>
          </div>
        </figure>
      </div>
      <div v-if="results.length > 1" class="flex flex-wrap justify-end gap-1.5" role="radiogroup" :aria-label="$t('Варианты')">
        <button
          v-for="(image, i) in results"
          :key="i"
          type="button"
          role="radio"
          :aria-checked="result === image"
          :aria-label="$t('Вариант {0}', [i + 1])"
          class="bg-muted/40 size-16 overflow-hidden rounded-lg border-2 transition-colors"
          :class="result === image ? 'border-primary' : 'border-transparent'"
          @click="result = image"
        >
          <img :src="image" alt="" class="size-full object-cover" />
        </button>
      </div>
    </div>

    <div ref="promptField" class="flex scroll-mt-4 flex-col gap-2 text-sm">
      <div class="flex items-center justify-between gap-2">
        <label for="ai-prompt">{{ $t("Что сделать") }}</label>
        <Button variant="outline" size="sm" class="h-8" @click="journalOpen = true">
          <History />{{ $t("Журнал") }}<span v-if="journal.length" class="text-muted-foreground">{{ journal.length }}{{ journalMore ? "+" : "" }}</span>
        </Button>
      </div>
      <Textarea
        id="ai-prompt"
        v-model="prompt"
        maxlength="1000"
        rows="3"
        :placeholder="$t('Например: плитка вокруг, цветник с белыми цветами, лавка справа')"
      />
    </div>

    <section class="flex flex-col gap-2 text-sm">
      <div class="flex items-center justify-between gap-2">
        {{ $t("Шаблоны") }}
        <Button
          v-if="!newTemplate"
          variant="ghost"
          size="sm"
          class="h-7 px-2 text-xs"
          @click="newTemplate = { title: '', text: prompt }"
        >
          <Plus />{{ $t("Новый шаблон") }}
        </Button>
      </div>
      <Skeleton v-if="promptsLoading" class="h-7 w-2/3" />
      <p v-else-if="!templates.length && !newTemplate" class="text-muted-foreground text-xs">
        {{ $t("Готовое описание целиком: клик заменяет текст в поле «Что сделать».") }}
      </p>
      <div v-if="templates.length" class="flex flex-wrap gap-1.5">
        <span
          v-for="p in templates"
          :key="p.id"
          class="bg-primary/15 hover:bg-primary/25 flex max-w-full items-center rounded-lg text-xs transition-colors"
        >
          <button type="button" class="min-w-0 truncate py-1.5 pl-2.5 font-medium" :class="p.mine ? 'pr-1' : 'pr-2.5'" :title="p.text" @click="prompt = p.text">
            {{ p.title }}
          </button>
          <button
            v-if="p.mine"
            type="button"
            class="text-muted-foreground hover:text-foreground grid place-items-center py-1 pr-1.5"
            :aria-label="$t('Удалить {0} {1}', [p.title ? $t('шаблон') : $t('фразу'), p.title ?? p.text])"
            @click="forget(p)"
          >
            <X class="size-3.5" />
          </button>
        </span>
      </div>
      <form v-if="newTemplate" class="bg-muted/30 flex flex-col gap-2 rounded-xl p-2.5" @submit.prevent="addTemplate">
        <Input v-model="newTemplate.title" maxlength="60" :placeholder="$t('Название, например «Стандарт»')" autofocus />
        <Textarea v-model="newTemplate.text" maxlength="1000" rows="3" :placeholder="$t('Что сделать: плитка, цветник, лавка…')" />
        <div class="flex justify-end gap-1.5">
          <Button type="button" variant="ghost" size="sm" @click="newTemplate = null">{{ $t("Отмена") }}</Button>
          <Button type="submit" size="sm" :disabled="!newTemplate.title.trim() || !newTemplate.text.trim()">{{ $t("Сохранить шаблон") }}</Button>
        </div>
      </form>
    </section>

    <section class="flex flex-col gap-2 text-sm">
      {{ $t("Быстрые фразы") }}
      <Skeleton v-if="promptsLoading" class="h-7 w-full" />
      <div v-else-if="phrases.length" class="flex flex-wrap gap-1.5">
        <span
          v-for="p in phrases"
          :key="p.id"
          class="bg-muted/60 hover:bg-muted flex max-w-full items-center rounded-lg text-xs transition-colors"
        >
          <button type="button" class="min-w-0 truncate py-1.5 pl-2.5" :class="p.mine ? 'pr-1' : 'pr-2.5'" :title="p.text" @click="usePrompt(p.text)">
            {{ p.text }}
          </button>
          <button
            v-if="p.mine"
            type="button"
            class="text-muted-foreground hover:text-foreground grid place-items-center py-1 pr-1.5"
            :aria-label="$t('Удалить {0} {1}', [p.title ? $t('шаблон') : $t('фразу'), p.title ?? p.text])"
            @click="forget(p)"
          >
            <X class="size-3.5" />
          </button>
        </span>
      </div>
      <form class="flex gap-1.5" @submit.prevent="addPhrase">
        <Input v-model="newPhrase" maxlength="200" :placeholder="$t('Новая фраза, например «без оградки»')" />
        <Button type="submit" variant="outline" :disabled="!newPhrase.trim()">{{ $t("Добавить") }}</Button>
      </form>
      <p class="text-muted-foreground text-xs">{{ $t("Клик по фразе дописывает её в «Что сделать». Видят все менеджеры.") }}</p>
    </section>

    <div class="flex flex-col gap-2 text-sm">
      {{ $t("Фото участка (необязательно)") }}
      <div v-if="plot" class="bg-muted/40 flex items-center gap-3 rounded-lg p-2">
        <img :src="plotUrl" alt="" class="size-20 shrink-0 rounded-lg object-cover" />
        <div class="flex min-w-0 flex-1 flex-col gap-2">
          <span class="truncate text-xs">{{ plot.name }}</span>
          <div class="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" as-child>
              <label class="cursor-pointer">
                <input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" @change="onPlotInput" />
                <RefreshCw />{{ $t("Заменить") }}
              </label>
            </Button>
            <Button variant="outline" size="sm" class="text-destructive" :aria-label="$t('Убрать фото участка')" @click="plot = null"><Trash2 />{{ $t("Удалить") }}</Button>
          </div>
        </div>
      </div>
      <label v-else class="bg-muted/40 hover:bg-muted cursor-pointer rounded-lg px-2 py-2 text-center text-xs">
        <input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" @change="onPlotInput" />
        {{ $t("Выбрать фото — без него GPT нарисует аккуратное кладбище") }}
      </label>
    </div>

    <AccessoryPicker v-model="accessories" :max="8" landscaping />

    <p class="text-muted-foreground text-xs">{{ $t("Всегда: кладбище, ясная погода, чистое голубое небо.") }}</p>

    <!-- Кнопки всегда на виду, пока прокручивают настройки -->
    <div class="bg-popover sticky bottom-0 z-10 flex flex-wrap gap-2 border-t py-3">
      <div class="bg-muted flex items-center rounded-lg p-0.5" role="radiogroup" :aria-label="$t('Сколько вариантов')" :title="$t('Сколько вариантов')">
        <button
          v-for="n in COUNTS"
          :key="n"
          type="button"
          role="radio"
          :aria-checked="count === n"
          :disabled="running"
          class="h-8 min-w-8 rounded-md px-2 text-sm tabular-nums transition-colors"
          :class="count === n ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'"
          @click="count = n"
        >
          {{ n }}
        </button>
      </div>
      <Button class="flex-auto" :variant="result ? 'outline' : 'default'" :disabled="running" @click="generate">
        <Loader2 v-if="running" class="animate-spin" /><MagicStick v-else />
        {{ running ? $t("Генерируем… {0} с", [seconds]) : result ? $t("Сгенерировать ещё раз") : $t("Сгенерировать") }}
      </Button>
      <template v-if="result">
        <Button variant="outline" size="icon" :aria-label="$t('На весь экран')" :title="$t('На весь экран')" @click="fullscreen = true"><FullScreen /></Button>
        <Button variant="outline" size="icon" :aria-label="$t('Скачать PNG')" :title="$t('Скачать PNG')" @click="download"><FileDown /></Button>
        <Button variant="outline" :disabled="journaled !== 'no'" @click="saveToJournal">
          <Loader2 v-if="journaled === 'saving'" class="animate-spin" /><Check v-else-if="journaled === 'yes'" /><BookmarkCircle v-else />
          {{ journaled === "yes" ? $t("В журнале") : $t("В журнал") }}
        </Button>
        <Button v-if="offered === 'yes'" class="flex-auto" @click="emit('close')"><ChevronLeft />{{ $t("Вернуться к просчёту") }}</Button>
        <Button v-else-if="props.preOrderId" class="flex-auto" :disabled="offered === 'saving'" @click="addToOffer">
          <Loader2 v-if="offered === 'saving'" class="animate-spin" /><LinkIcon v-else />
          {{ $t("Добавить в предложение") }}
        </Button>
      </template>
    </div>

    <Dialog v-model:open="journalOpen">
      <DialogContent class="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHead :icon="History" :title="$t('Журнал ИИ-фото')" />
        <p v-if="!journalLoading && !journal.length" class="text-muted-foreground text-sm">
          {{ $t("Удачное фото сохраните кнопкой «В журнал»: его увидят все, описание можно повторить. Хранится 90 дней.") }}
        </p>
        <ul v-if="journal.length" class="flex flex-col divide-y">
          <li v-for="item in journal" :key="item.id" class="flex flex-wrap items-center gap-3 py-2.5">
            <button type="button" class="shrink-0" :aria-label="$t('Показать фото из журнала')" @click="showFromJournal(item)">
              <img :src="item.url" alt="" loading="lazy" class="bg-muted/40 size-16 rounded-lg object-cover" />
            </button>
            <div class="flex min-w-0 flex-1 basis-48 flex-col gap-0.5">
              <p class="line-clamp-2 text-sm" :title="item.prompt">{{ item.prompt || $t("Без описания") }}</p>
              <p class="text-muted-foreground truncate text-xs">
                {{ [item.author, journalDate(item.createdAt), item.accessories.length ? $t("с сайта: {0}", [item.accessories.length]) : ""].filter(Boolean).join(" · ") }}
              </p>
            </div>
            <div class="ml-auto flex shrink-0 gap-1">
              <Button variant="outline" size="sm" @click="showFromJournal(item)"><Eye />{{ $t("Показать") }}</Button>
              <Button variant="outline" size="sm" @click="repeatFromJournal(item)"><RefreshCw />{{ $t("Повторить") }}</Button>
              <Button
                v-if="item.mine"
                variant="ghost"
                size="icon"
                class="text-muted-foreground hover:text-destructive size-8"
                :aria-label="$t('Удалить из журнала')"
                @click="forgetJournal(item)"
              >
                <Trash2 />
              </Button>
              <span v-else class="size-8" aria-hidden="true" />
            </div>
          </li>
        </ul>
        <Skeleton v-if="journalLoading" class="h-16 w-full" />
        <Button v-else-if="journalMore" variant="ghost" size="sm" class="self-center" @click="loadJournal(journal.at(-1)?.createdAt)">
          {{ $t("Показать ещё") }}
        </Button>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="fullscreen">
      <DialogContent
        class="grid h-[100dvh] max-h-none w-screen max-w-none place-items-center rounded-none border-0 bg-black p-3 text-white sm:max-w-none"
      >
        <DialogTitle class="sr-only">{{ $t("Визуализация на весь экран") }}</DialogTitle>
        <img
          v-if="result"
          :src="result"
          :alt="$t('Визуализация памятника на кладбище')"
          class="max-h-[calc(100dvh-1.5rem)] max-w-full cursor-zoom-out object-contain"
          @click="fullscreen = false"
        />
      </DialogContent>
    </Dialog>
  </div>
</template>
