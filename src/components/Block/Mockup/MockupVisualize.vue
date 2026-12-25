<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useTemplateRef, watch } from "vue";
import { toast } from "vue-sonner";
import {
  BookmarkCircle,
  Check,
  ChevronDown,
  ChevronLeft,
  Eye,
  FileDown,
  FullScreen,
  History,
  LinkIcon,
  Loader2,
  MagicStick,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import DialogHead from "@/components/base/DialogHead.vue";
import AccessoryPicker from "./AccessoryPicker.vue";
import Fold from "./Fold.vue";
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
// Варианты (до 4): у каждого своё описание и свой набор картинок с сайта, каждый — отдельный запрос.
// Общие: картинка макета и фото участка. preOrderId: макет просчёта — фото можно добавить в предложение клиенту.
// resultTo — куда вынести результат и кнопки (правая колонка конструктора на широком экране); пусто — здесь же.
const props = defineProps<{ mockup: Mockup; preOrderId?: string | null; variant?: number; resultTo?: string }>();
const emit = defineEmits<{ offered: [photos: OfferState["photos"]]; close: [] }>();

interface Variant {
  prompt: string;
  accessories: SiteAccessory[];
}
const MAX_VARIANTS = 4;
const variants = ref<Variant[]>([{ prompt: "", accessories: [] }]);
const active = ref(0);
const current = computed(() => variants.value[active.value]);
const prompt = computed({
  get: () => current.value.prompt,
  set: (value: string) => (current.value.prompt = value),
});
const accessories = computed({
  get: () => current.value.accessories,
  set: (value: SiteAccessory[]) => (current.value.accessories = value),
});
// Новый вариант — копия открытого: дальше его меняют.
function addVariant() {
  variants.value.push({ prompt: current.value.prompt, accessories: [...current.value.accessories] });
  active.value = variants.value.length - 1;
}
function removeVariant(i: number) {
  variants.value.splice(i, 1);
  active.value = Math.min(active.value, variants.value.length - 1);
}
const variantLabel = (i: number) => tr("В{0}", [i + 1]);

const promptField = useTemplateRef<HTMLElement>("promptField");
const plot = ref<File | null>(null);
const open = ref({ phrases: false, plot: false, site: false });

// Пример рядом с результатом — макет, из которого делается фото (в конструкторе он и так в центре).
const example = ref("");
const showExample = (blob: Blob) => {
  URL.revokeObjectURL(example.value);
  example.value = URL.createObjectURL(blob);
};
// Рисуем, когда блок «Пример» виден: при открытии или когда экран сузился и результат вернулся наверх.
watch(
  () => props.resultTo,
  async (to) => {
    if (to || example.value) return;
    try {
      showExample(await renderMockupImage(props.mockup));
    } catch (error) {
      console.error("Ошибка превью макета:", error);
    }
  },
  { immediate: true },
);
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

// Готовые фото: по одному на вариант, с описанием и набором, с которыми оно сделано (выбор могли поменять потом).
interface Shot {
  label: string;
  prompt: string;
  accessories: SiteAccessory[];
  status: "pending" | "done" | "error";
  image?: string;
}
const shots = ref<Shot[]>([]);
const shown = ref(0);
const shot = computed<Shot | undefined>(() => shots.value[shown.value]);
const result = computed(() => (shot.value?.status === "done" ? shot.value.image! : null));
const running = computed(() => shots.value.some((s) => s.status === "pending"));
const big = computed(() => shots.value.length > 0);
const seconds = ref(0);
let timer: ReturnType<typeof setInterval> | undefined;
let alive = true;
onUnmounted(() => {
  alive = false;
  clearInterval(timer);
});

const errorText = (error: unknown) =>
  trData((error as { response?: { data?: { message?: string } } }).response?.data?.message) ?? (error as Error).message ?? tr("Не удалось сгенерировать");

// Один вариант: свои загрузки (сервер удаляет файлы после генерации), запуск и опрос раз в 3 секунды до 5 минут.
async function run(target: Shot, image: Blob) {
  try {
    const mockupKey = (await uploadDraftPhoto(image)).key;
    const plotKey = plot.value ? (await uploadDraftPhoto(plot.value)).key : undefined;
    const id = await startVisualization({ mockupKey, plotKey, accessories: target.accessories, prompt: target.prompt });
    for (let i = 0; i < 100 && alive; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      const job = await fetchVisualization(id);
      if (job.status === "done") {
        target.image = job.image!;
        target.status = "done";
        if (!result.value) shown.value = shots.value.indexOf(target); // первое готовое — сразу на экран
        return;
      }
      if (job.status === "error") throw new Error(job.message);
    }
    if (alive) throw new Error(tr("Генерация не уложилась в 5 минут"));
  } catch (error) {
    console.error("Ошибка визуализации:", error);
    target.status = "error";
    toast.error(`${target.label}: ${errorText(error)}`);
  }
}

const pair = useTemplateRef<HTMLElement>("pair");
async function generate() {
  shots.value = variants.value.map((v, i) => ({
    label: variantLabel(i),
    prompt: v.prompt.trim(),
    accessories: [...v.accessories],
    status: "pending",
  }));
  shown.value = 0;
  offeredBy.value = {};
  journaledBy.value = {};
  seconds.value = 0;
  clearInterval(timer);
  timer = setInterval(() => seconds.value++, 1000);
  pair.value?.scrollIntoView({ behavior: "smooth", block: "start" });
  try {
    const image = await renderMockupImage(props.mockup);
    showExample(image);
    await Promise.all(shots.value.map((s) => run(s, image)));
  } catch (error) {
    console.error("Ошибка визуализации:", error);
    shots.value.forEach((s) => s.status === "pending" && (s.status = "error"));
    toast.error(errorText(error));
  } finally {
    clearInterval(timer);
  }
}

// Само ИИ-фото на сервере не хранится — сохраняем только то, что менеджер добавил в предложение или в журнал.
// Состояние кнопок — у каждого фото своё.
type Step = "no" | "saving" | "yes";
const offeredBy = ref<Record<string, Step>>({});
const journaledBy = ref<Record<string, Step>>({});
const offered = computed<Step>(() => (result.value && offeredBy.value[result.value]) || "no");
const journaled = computed<Step>(() => (result.value && journaledBy.value[result.value]) || "no");
async function addToOffer() {
  const { image, accessories: used } = shot.value as Required<Shot>;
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
// «Показать» — фото крупно и в результат (скачать, в предложение), «Повторить» — описание и картинки с сайта в открытый вариант.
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
  const { image, prompt: text, accessories: used } = shot.value as Required<Shot>;
  journaledBy.value[image] = "saving";
  try {
    const { key } = await uploadDraftPhoto(await (await fetch(image)).blob(), undefined, "journal");
    journal.value.unshift(await addJournal({ fileKey: key, prompt: text, accessories: used }));
    journaledBy.value[image] = "yes";
    toast.success(tr("Фото сохранено в журнал"));
  } catch (error) {
    console.error("Ошибка сохранения в журнал:", error);
    journaledBy.value[image] = "no"; // текст ошибки API показывает общий перехватчик axios
  }
}
function showFromJournal(item: JournalItem) {
  if (running.value) return; // иначе текущие варианты пропадут, а их результат потеряется
  journalOpen.value = false;
  shots.value = [{ label: tr("Журнал"), prompt: item.prompt, accessories: [...item.accessories], status: "done", image: item.url }];
  shown.value = 0;
  journaledBy.value = { [item.url]: "yes" };
  offeredBy.value = {};
  fullscreen.value = true; // сразу крупно: после закрытия фото остаётся в результате с кнопками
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
  <div class="touch-ui flex flex-col gap-4">
    <!-- Результат и кнопки: в конструкторе на широком экране — в правой колонке, иначе — наверху -->
    <Teleport :to="resultTo ?? 'body'" :disabled="!resultTo" defer>
      <div ref="pair" class="flex scroll-mt-4 flex-col gap-2 text-sm">
        <div class="grid gap-3" :class="resultTo ? 'grid-cols-1' : 'grid-cols-2'">
          <figure v-if="!resultTo" class="flex flex-col gap-2">
            <figcaption>{{ $t("Пример") }}</figcaption>
            <div class="bg-muted/40 grid place-items-center overflow-hidden rounded-xl" :class="big ? 'h-[45vh]' : 'h-40'">
              <img v-if="example" :src="example" :alt="$t('Макет памятника')" class="size-full min-h-0 object-contain" />
            </div>
          </figure>
          <figure class="flex flex-col gap-2">
            <figcaption>{{ $t("ИИ-фото") }}<span v-if="shot && shots.length > 1" class="text-muted-foreground"> · {{ shot.label }}</span></figcaption>
            <div
              class="bg-muted/40 grid place-items-center overflow-hidden rounded-xl"
              :class="resultTo ? 'aspect-[2/3]' : big ? 'h-[45vh]' : 'h-40'"
            >
              <img
                v-if="result"
                :src="result"
                :alt="$t('Визуализация памятника на кладбище')"
                class="size-full min-h-0 cursor-zoom-in object-contain"
                @click="fullscreen = true"
              />
              <p v-else class="text-muted-foreground flex flex-col items-center gap-2 p-3 text-center text-xs">
                <Loader2 v-if="shot?.status === 'pending'" class="size-6 animate-spin" />
                {{
                  shot?.status === "pending"
                    ? $t("Обычно до минуты")
                    : shot?.status === "error"
                      ? $t("Не удалось сгенерировать")
                      : $t("Здесь появится фото")
                }}
              </p>
            </div>
          </figure>
        </div>
        <div v-if="shots.length > 1" class="flex flex-wrap justify-end gap-1.5" role="radiogroup" :aria-label="$t('Варианты')">
          <button
            v-for="(s, i) in shots"
            :key="i"
            type="button"
            role="radio"
            :aria-checked="shown === i"
            :aria-label="s.label"
            class="bg-muted/40 relative grid size-16 place-items-center overflow-hidden rounded-lg border-2 transition-colors"
            :class="shown === i ? 'border-primary' : 'border-transparent'"
            @click="shown = i"
          >
            <img v-if="s.status === 'done'" :src="s.image" alt="" class="size-full object-cover" />
            <Loader2 v-else-if="s.status === 'pending'" class="size-4 animate-spin" />
            <X v-else class="text-destructive size-4" />
            <span class="bg-background/80 absolute bottom-0.5 left-0.5 rounded px-1 text-[10px] leading-4">{{ s.label }}</span>
          </button>
        </div>

        <!-- Кнопки: в колонке настроек прилипают к низу, пока прокручивают -->
        <div class="flex flex-wrap gap-2 py-3" :class="!resultTo && 'bg-popover sticky bottom-0 z-10 border-t'">
          <Button class="flex-auto" :variant="result ? 'outline' : 'default'" :disabled="running" @click="generate">
            <Loader2 v-if="running" class="animate-spin" /><MagicStick v-else />
            {{
              running
                ? $t("Генерируем… {0} с", [seconds])
                : variants.length > 1
                  ? $t("Сгенерировать вариантов: {0}", [variants.length])
                  : result
                    ? $t("Сгенерировать ещё раз")
                    : $t("Сгенерировать")
            }}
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
      </div>
    </Teleport>

    <!-- Варианты: у каждого своё описание и свой набор картинок с сайта -->
    <div class="flex flex-wrap items-center gap-1.5 text-sm" role="tablist" :aria-label="$t('Варианты')">
      <span
        v-for="(v, i) in variants"
        :key="i"
        class="flex items-center rounded-lg text-xs transition-colors"
        :class="active === i ? 'bg-primary text-primary-foreground' : 'bg-muted/60 hover:bg-muted'"
      >
        <button
          type="button"
          role="tab"
          :aria-selected="active === i"
          class="py-1.5 pl-2.5"
          :class="variants.length > 1 && active === i ? 'pr-1' : 'pr-2.5'"
          :title="v.prompt || $t('Без описания')"
          @click="active = i"
        >
          {{ variantLabel(i) }}<span v-if="v.accessories.length" class="opacity-70"> · {{ v.accessories.length }}</span>
        </button>
        <button
          v-if="variants.length > 1 && active === i"
          type="button"
          class="grid place-items-center py-1 pr-1.5"
          :aria-label="$t('Удалить вариант {0}', [variantLabel(i)])"
          @click="removeVariant(i)"
        >
          <X class="size-3.5" />
        </button>
      </span>
      <Button
        v-if="variants.length < MAX_VARIANTS"
        variant="ghost"
        size="sm"
        class="h-7 px-2 text-xs"
        :title="$t('Копия открытого варианта — поменяйте описание или набор')"
        @click="addVariant"
      >
        <Plus />{{ $t("Вариант") }}
      </Button>
    </div>

    <div ref="promptField" class="flex scroll-mt-4 flex-col gap-2 text-sm">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <label for="ai-prompt" class="whitespace-nowrap">{{ $t("Что сделать") }}</label>
        <div class="flex gap-1.5">
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button variant="outline" size="sm" class="h-8" :disabled="promptsLoading">{{ $t("Шаблоны") }}<ChevronDown /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" class="max-w-72">
              <DropdownMenuItem v-for="p in templates" :key="p.id" class="justify-between gap-2" :title="p.text" @select="prompt = p.text">
                <span class="truncate">{{ p.title }}</span>
                <button
                  v-if="p.mine"
                  type="button"
                  class="text-muted-foreground hover:text-destructive -my-1 grid place-items-center p-1"
                  :aria-label="$t('Удалить {0} {1}', [$t('шаблон'), p.title])"
                  @click.stop="forget(p)"
                  @pointerdown.stop
                >
                  <Trash2 class="size-3.5" />
                </button>
              </DropdownMenuItem>
              <DropdownMenuSeparator v-if="templates.length" />
              <DropdownMenuItem @select="newTemplate = { title: '', text: prompt }"><Plus />{{ $t("Новый шаблон") }}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="outline" size="sm" class="h-8" @click="journalOpen = true">
            <History />{{ $t("Журнал") }}<span v-if="journal.length" class="text-muted-foreground">{{ journal.length }}{{ journalMore ? "+" : "" }}</span>
          </Button>
        </div>
      </div>
      <Textarea
        id="ai-prompt"
        v-model="prompt"
        maxlength="1000"
        rows="3"
        :placeholder="$t('Например: плитка вокруг, цветник с белыми цветами, лавка справа')"
      />
      <form v-if="newTemplate" class="bg-muted/30 flex flex-col gap-2 rounded-xl p-2.5" @submit.prevent="addTemplate">
        <Input v-model="newTemplate.title" maxlength="60" :placeholder="$t('Название, например «Стандарт»')" autofocus />
        <Textarea v-model="newTemplate.text" maxlength="1000" rows="3" :placeholder="$t('Что сделать: плитка, цветник, лавка…')" />
        <div class="flex justify-end gap-1.5">
          <Button type="button" variant="ghost" size="sm" @click="newTemplate = null">{{ $t("Отмена") }}</Button>
          <Button type="submit" size="sm" :disabled="!newTemplate.title.trim() || !newTemplate.text.trim()">{{ $t("Сохранить шаблон") }}</Button>
        </div>
      </form>
    </div>

    <Fold v-model:open="open.phrases" :title="$t('Быстрые фразы')" :hint="phrases.length ? String(phrases.length) : ''">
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
            :aria-label="$t('Удалить {0} {1}', [$t('фразу'), p.text])"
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
    </Fold>

    <Fold v-model:open="open.site" :title="$t('Ресурсы')" :hint="accessories.length ? `${accessories.length} / 8` : ''">
      <AccessoryPicker v-model="accessories" :max="8" landscaping bare />
    </Fold>

    <Fold v-model:open="open.plot" :title="$t('Фото участка')" :hint="plot ? $t('выбрано') : $t('необязательно')">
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
    </Fold>

    <Dialog v-model:open="journalOpen">
      <DialogContent class="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHead :icon="History" :title="$t('Журнал ИИ-фото')" />
        <p v-if="!journalLoading && !journal.length" class="text-muted-foreground text-sm">
          {{ $t("Удачное фото сохраните кнопкой «В журнал»: его увидят все, описание можно повторить. Хранится 90 дней.") }}
        </p>
        <ul v-if="journal.length" class="flex flex-col divide-y">
          <li v-for="item in journal" :key="item.id" class="flex flex-wrap items-center gap-3 py-2.5">
            <button type="button" class="shrink-0 disabled:opacity-50" :disabled="running" :aria-label="$t('Показать фото из журнала')" @click="showFromJournal(item)">
              <img :src="item.url" alt="" loading="lazy" class="bg-muted/40 size-16 rounded-lg object-cover" />
            </button>
            <div class="flex min-w-0 flex-1 basis-48 flex-col gap-0.5">
              <p class="line-clamp-2 text-sm" :title="item.prompt">{{ item.prompt || $t("Без описания") }}</p>
              <p class="text-muted-foreground truncate text-xs">
                {{ [item.author, journalDate(item.createdAt), item.accessories.length ? $t("с сайта: {0}", [item.accessories.length]) : ""].filter(Boolean).join(" · ") }}
              </p>
            </div>
            <div class="ml-auto flex shrink-0 gap-1">
              <Button variant="outline" size="sm" :disabled="running" @click="showFromJournal(item)"><Eye />{{ $t("Показать") }}</Button>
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
