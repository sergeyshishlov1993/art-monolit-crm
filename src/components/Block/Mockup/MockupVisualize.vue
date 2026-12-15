<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { toast } from "vue-sonner";
import { FileDown, FullScreen, Gallery, LinkIcon, Loader2, MagicStick, Plus, X } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { fetchSiteProducts } from "@/services/mockupVariants";
import {
  deletePrompt,
  fetchPrompts,
  fetchVisualization,
  savePrompt,
  startVisualization,
  uploadDraftPhoto,
} from "@/services/mockupDrafts";
import type { QuickPrompt } from "@/services/mockupDrafts";
import { addOfferPhoto } from "@/services/offers";
import { confirmDelete } from "@/services/confirm";
import { downloadBlob, renderMockupImage } from "@/utils/mockup";
import type { Mockup, SiteProduct } from "@/utils/mockup";

// Визуализация памятника на кладбище через GPT — картинка для показа клиенту, не макет.
// Уходят: картинка макета, фото участка (если есть), выбранные аксессуары с сайта и пожелания.
// preOrderId: макет просчёта — фото можно добавить в предложение клиенту.
const props = defineProps<{ mockup: Mockup; preOrderId?: string | null }>();

const prompt = ref("");
const plot = ref<File | null>(null);
const accessories = ref<SiteProduct[]>([]);
const picked = ref(new Set<string>());
const MAX_ACCESSORIES = 8;

onMounted(async () => {
  try {
    accessories.value = (await fetchSiteProducts({ category: "accessories", search: "", page: 1 })).products;
  } catch (error) {
    console.error("Ошибка загрузки аксессуаров:", error);
  }
});

// Шаблоны (с названием) заменяют описание целиком, быстрые фразы дописываются в него. Общие для всех.
const prompts = ref<QuickPrompt[]>([]);
const templates = computed(() => prompts.value.filter((p) => p.title));
const phrases = computed(() => prompts.value.filter((p) => !p.title));
onMounted(async () => {
  try {
    prompts.value = await fetchPrompts();
  } catch (error) {
    console.error("Ошибка загрузки быстрых фраз:", error);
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
    toast.error("Не удалось сохранить");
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
  confirmDelete(`Удалить ${p.title ? `шаблон «${p.title}»` : `фразу «${p.text}»`} для всех?`, async () => {
    try {
      await deletePrompt(p.id);
      prompts.value = prompts.value.filter((x) => x.id !== p.id);
    } catch (error) {
      console.error("Ошибка удаления фразы:", error);
      toast.error("Не удалось удалить фразу");
    }
  });
}

function toggle(id: string) {
  if (picked.value.has(id)) picked.value.delete(id);
  else if (picked.value.size < MAX_ACCESSORIES) picked.value.add(id);
}

const onPlotInput = (e: Event) => {
  plot.value = (e.target as HTMLInputElement).files?.[0] ?? null;
  (e.target as HTMLInputElement).value = "";
};

const running = ref(false);
const seconds = ref(0);
const result = ref<string | null>(null);
let timer: ReturnType<typeof setInterval> | undefined;
let alive = true;
onUnmounted(() => {
  alive = false;
  clearInterval(timer);
});

async function generate() {
  running.value = true;
  result.value = null;
  offered.value = "no";
  seconds.value = 0;
  timer = setInterval(() => seconds.value++, 1000);
  try {
    const mockupKey = (await uploadDraftPhoto(await renderMockupImage(props.mockup))).key;
    const plotKey = plot.value ? (await uploadDraftPhoto(plot.value)).key : undefined;
    const id = await startVisualization({
      mockupKey,
      plotKey,
      accessories: accessories.value
        .filter((a) => picked.value.has(a.id))
        .map((a) => ({ name: a.name, url: a.imageUrl })),
      prompt: prompt.value,
    });
    // Ждём до 5 минут, спрашивая раз в 3 секунды.
    for (let i = 0; i < 100 && alive; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      const job = await fetchVisualization(id);
      if (job.status === "done") return (result.value = job.image!);
      if (job.status === "error") throw new Error(job.message);
    }
    if (alive) throw new Error("Генерация не уложилась в 5 минут");
  } catch (error) {
    console.error("Ошибка визуализации:", error);
    const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
    toast.error(message ?? (error as Error).message ?? "Не удалось сгенерировать");
  } finally {
    running.value = false;
    clearInterval(timer);
  }
}

// Само ИИ-фото на сервере не хранится — сохраняем только то, что менеджер добавил в предложение.
const offered = ref<"no" | "saving" | "yes">("no");
async function addToOffer() {
  offered.value = "saving";
  try {
    const { key } = await uploadDraftPhoto(await (await fetch(result.value!)).blob());
    await addOfferPhoto(props.preOrderId!, key);
    offered.value = "yes";
    toast.success("Фото добавлено в предложение клиенту");
  } catch (error) {
    console.error("Ошибка добавления фото в предложение:", error);
    offered.value = "no"; // текст ошибки API показывает общий перехватчик axios
  }
}

// Просмотр на весь экран: окно на всю страницу, закрыть — Esc, крестик или клик по фото.
const fullscreen = ref(false);

const download = async () =>
  downloadBlob(await (await fetch(result.value!)).blob(), `визуализация-${props.mockup.product.name}.png`);
</script>

<template>
  <div class="flex flex-col gap-5">
    <label class="flex flex-col gap-2 text-sm">
      Что сделать
      <Textarea
        v-model="prompt"
        maxlength="1000"
        rows="3"
        placeholder="Например: плитка вокруг, цветник с белыми цветами, лавка справа"
      />
    </label>

    <section class="flex flex-col gap-2 text-sm">
      <div class="flex items-center justify-between gap-2">
        Шаблоны
        <Button
          v-if="!newTemplate"
          variant="ghost"
          size="sm"
          class="h-7 px-2 text-xs"
          @click="newTemplate = { title: '', text: prompt }"
        >
          <Plus />Новый шаблон
        </Button>
      </div>
      <p v-if="!templates.length && !newTemplate" class="text-muted-foreground text-xs">
        Готовое описание целиком: клик заменяет текст в поле «Что сделать».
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
            class="text-muted-foreground hover:text-foreground py-1 pr-1.5"
            :aria-label="`Удалить ${p.title ? 'шаблон' : 'фразу'} ${p.title ?? p.text}`"
            @click="forget(p)"
          >
            <X class="size-3.5" />
          </button>
        </span>
      </div>
      <form v-if="newTemplate" class="bg-muted/30 flex flex-col gap-2 rounded-xl p-2.5" @submit.prevent="addTemplate">
        <Input v-model="newTemplate.title" maxlength="60" placeholder="Название, например «Стандарт»" autofocus />
        <Textarea v-model="newTemplate.text" maxlength="1000" rows="3" placeholder="Что сделать: плитка, цветник, лавка…" />
        <div class="flex justify-end gap-1.5">
          <Button type="button" variant="ghost" size="sm" @click="newTemplate = null">Отмена</Button>
          <Button type="submit" size="sm" :disabled="!newTemplate.title.trim() || !newTemplate.text.trim()">Сохранить шаблон</Button>
        </div>
      </form>
    </section>

    <section class="flex flex-col gap-2 text-sm">
      Быстрые фразы
      <div v-if="phrases.length" class="flex flex-wrap gap-1.5">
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
            class="text-muted-foreground hover:text-foreground py-1 pr-1.5"
            :aria-label="`Удалить ${p.title ? 'шаблон' : 'фразу'} ${p.title ?? p.text}`"
            @click="forget(p)"
          >
            <X class="size-3.5" />
          </button>
        </span>
      </div>
      <form class="flex gap-1.5" @submit.prevent="addPhrase">
        <Input v-model="newPhrase" maxlength="200" placeholder="Новая фраза, например «без оградки»" />
        <Button type="submit" variant="outline" :disabled="!newPhrase.trim()">Добавить</Button>
      </form>
      <p class="text-muted-foreground text-xs">Клик по фразе дописывает её в «Что сделать». Видят все менеджеры.</p>
    </section>

    <div class="flex flex-col gap-2 text-sm">
      Фото участка (необязательно)
      <div v-if="plot" class="bg-muted/40 flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs">
        <Gallery class="text-muted-foreground size-4 shrink-0" />
        <span class="min-w-0 flex-1 truncate">{{ plot.name }}</span>
        <button type="button" aria-label="Убрать фото участка" @click="plot = null"><X class="size-4" /></button>
      </div>
      <label v-else class="bg-muted/40 hover:bg-muted cursor-pointer rounded-lg px-2 py-2 text-center text-xs">
        <input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" @change="onPlotInput" />
        Выбрать фото — без него GPT нарисует аккуратное кладбище
      </label>
    </div>

    <div v-if="accessories.length" class="flex flex-col gap-2 text-sm">
      Аксессуары {{ picked.size ? `· ${picked.size}` : "" }}
      <div class="grid grid-cols-4 gap-1.5">
        <button
          v-for="a in accessories"
          :key="a.id"
          type="button"
          :title="a.name"
          :aria-label="a.name"
          :aria-pressed="picked.has(a.id)"
          class="bg-muted/40 aspect-square overflow-hidden rounded-lg border-2 transition-colors"
          :class="picked.has(a.id) ? 'border-primary' : 'border-transparent'"
          @click="toggle(a.id)"
        >
          <img :src="a.imageUrl" alt="" class="size-full object-cover" loading="lazy" />
        </button>
      </div>
    </div>

    <p class="text-muted-foreground text-xs">Всегда: кладбище, ясная погода, чистое голубое небо.</p>

    <Button :disabled="running" @click="generate">
      <Loader2 v-if="running" class="animate-spin" /><MagicStick v-else />
      {{ running ? `Генерируем… ${seconds} с` : "Сгенерировать" }}
    </Button>
    <p v-if="running" class="text-muted-foreground text-xs">Обычно до минуты.</p>

    <template v-if="result">
      <img
        :src="result"
        alt="Визуализация памятника на кладбище"
        class="w-full cursor-zoom-in rounded-xl"
        @click="fullscreen = true"
      />
      <p class="text-muted-foreground text-xs">Визуализация для показа клиенту, не макет.</p>
      <div class="grid grid-cols-2 gap-2">
        <Button variant="outline" @click="fullscreen = true"><FullScreen />На весь экран</Button>
        <Button variant="outline" @click="download"><FileDown />Скачать PNG</Button>
        <Button v-if="props.preOrderId" class="col-span-2" :disabled="offered !== 'no'" @click="addToOffer">
          <Loader2 v-if="offered === 'saving'" class="animate-spin" /><LinkIcon v-else />
          {{ offered === "yes" ? "Добавлено в предложение" : "Добавить в предложение" }}
        </Button>
      </div>
    </template>

    <Dialog v-model:open="fullscreen">
      <DialogContent
        class="grid h-[100dvh] max-h-none w-screen max-w-none place-items-center rounded-none border-0 bg-black p-3 text-white sm:max-w-none"
      >
        <DialogTitle class="sr-only">Визуализация на весь экран</DialogTitle>
        <img
          v-if="result"
          :src="result"
          alt="Визуализация памятника на кладбище"
          class="max-h-[calc(100dvh-1.5rem)] max-w-full cursor-zoom-out object-contain"
          @click="fullscreen = false"
        />
      </DialogContent>
    </Dialog>
  </div>
</template>
