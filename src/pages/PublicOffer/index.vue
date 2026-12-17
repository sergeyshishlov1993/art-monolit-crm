<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { useEventListener } from "@vueuse/core";
import { ApiUrl } from "@/services/api";
import { Globe, Loader2, MapPoint, Phone } from "@/lib/icons";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import IconLogo from "@/assets/icons/IconLogo.vue";
import type { PublicOffer } from "@/services/offers";
import { formatMoney, formatUAH } from "@/utils/money";

// Предложение клиенту по ссылке из просчёта: карточка на каждый вариант (картинки, цены, итог), аксессуары, контакты. Без входа.
// Тексты — на украинском, для клиента; названия позиций — как в просчёте. Цвета — как на сайте компании, светлая или тёмная тема по устройству клиента.
const route = useRoute();
const offer = ref<PublicOffer | null>(null);
const state = ref<"loading" | "ok" | "missing">("loading");

// Клик по картинке открывает её на весь экран здесь же.
const opened = ref<{ title: string; url: string } | null>(null);

// Картинки рядом и одного размера (пропорции макета), лишнее обрезается; целиком — на весь экран.
const variants = computed(() =>
  (offer.value?.variants ?? []).map((v, i) => ({
    title: v.name || (offer.value!.variants.length > 1 ? `Варіант ${i + 1}` : ""),
    total: v.total,
    pictures: [
      ...v.photos.map((url) => ({ title: "Як це виглядатиме", url })),
      ...v.mockups.map((url) => ({ title: "Попередній макет", url })),
    ],
    hasPhoto: v.photos.length > 0,
    groups: [
      { title: "Матеріали", rows: v.materials.map((m) => ({ name: m.name, note: m.quantity === 1 ? "" : `${formatMoney(m.quantity)} × ${formatUAH(m.price)}`, sum: m.sum })) },
      { title: "Роботи", rows: v.works.map((w) => ({ ...w, note: "" })) },
      { title: "Послуги", rows: v.services.map((s) => ({ ...s, note: "" })) },
    ].filter((g) => g.rows.length),
  })),
);
// В нижней полосе — цена варианта, до которого долистали: последняя карточка, чей верх выше середины экрана.
const cards = ref<HTMLElement[]>([]);
const current = ref(0);
useEventListener(
  window,
  "scroll",
  () => {
    current.value = Math.max(0, cards.value.filter((c) => c.getBoundingClientRect().top < innerHeight / 2).length - 1);
  },
  { passive: true },
);
const countText = (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "варіант" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "варіанти" : "варіантів"} на вибір`;
const tel = computed(() => offer.value?.phone && `tel:${offer.value.phone.replace(/[^\d+]/g, "")}`);

onMounted(async () => {
  const res = await fetch(`${ApiUrl}/public/offers/${encodeURIComponent(String(route.params.token))}`).catch(() => null);
  if (res?.ok) {
    offer.value = await res.json();
    document.documentElement.lang = "uk";
    document.title = `Пропозиція №${offer.value!.number} — ART Monolit`;
  }
  state.value = res?.ok ? "ok" : "missing";
});
</script>

<template>
  <main class="offer min-h-dvh">
    <header class="bar">
      <div class="wrap flex h-16 items-center justify-between gap-4">
        <div class="flex items-center gap-2.5">
          <IconLogo class="h-11 w-auto" aria-hidden="true" />
          <span class="gold text-xs font-semibold tracking-[0.12em] whitespace-nowrap max-[399px]:hidden sm:text-sm">ART MONOLIT</span>
        </div>
        <a v-if="offer?.phone" :href="tel!" class="flex items-center gap-2 text-sm font-semibold whitespace-nowrap tabular-nums sm:text-base"><Phone class="gold size-5 shrink-0" />{{ offer.phone }}</a>
      </div>
    </header>

    <p v-if="state === 'loading'" class="wrap soft flex items-center gap-2 py-12"><Loader2 class="size-5 animate-spin" />Завантаження…</p>
    <p v-else-if="state === 'missing'" class="wrap soft py-12">Пропозицію не знайдено. Перевірте посилання або зв'яжіться з менеджером.</p>

    <template v-else-if="offer">
      <div class="wrap flex flex-col gap-6 py-6 sm:gap-8 sm:py-10">
        <div class="flex flex-col gap-1">
          <p class="soft text-sm">Пропозиція №{{ offer.number }} від {{ new Date(offer.publishedAt).toLocaleDateString("uk") }}</p>
          <h1 class="text-2xl leading-tight font-semibold text-balance sm:text-4xl">{{ offer.name || "Ваша пропозиція" }}</h1>
          <p v-if="variants.length > 1" class="text-lg">{{ countText(variants.length) }}</p>
        </div>

        <article v-for="(v, i) in variants" :key="i" ref="cards" class="card grid gap-5 p-4 sm:p-7" :class="v.pictures.length > 0 && 'lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-9'">
          <h2 v-if="v.title" class="gold col-span-full text-2xl font-semibold">{{ v.title }}</h2>
          <div v-if="v.pictures.length" class="flex flex-col gap-3">
            <!-- По две в ряд, три — в один ряд; неполный ряд стоит по центру -->
            <div class="flex flex-wrap justify-center gap-3" :class="v.pictures.length === 1 && 'max-w-md'">
              <figure
                v-for="p in v.pictures"
                :key="p.url"
                class="flex min-w-0 flex-col justify-between gap-2"
                :class="v.pictures.length === 1 ? 'w-full' : ['w-[calc((100%-0.75rem)/2)]', v.pictures.length === 3 && 'sm:w-[calc((100%-1.5rem)/3)]']"
              >
                <figcaption class="leading-tight font-bold" :class="v.pictures.length === 3 ? 'text-[min(3.9vw,1.125rem)]' : 'text-[min(3.9vw,1.5rem)]'">{{ p.title }}</figcaption>
                <button type="button" class="cursor-zoom-in" :aria-label="`${p.title}: на весь екран`" @click="opened = p">
                  <img :src="p.url" alt="" class="aspect-[5/7] w-full rounded-lg border border-black/10 object-cover" loading="lazy" />
                </button>
              </figure>
            </div>
            <p v-if="v.hasPhoto" class="soft text-xs">Візуалізація: на місці вигляд може трохи відрізнятися.</p>
          </div>

          <div class="flex flex-col">
            <table class="w-full text-[15px]">
              <tbody v-for="g in v.groups" :key="g.title">
                <tr>
                  <th colspan="2" scope="rowgroup" class="soft pt-4 pb-1 text-left text-sm font-medium">{{ g.title }}</th>
                </tr>
                <tr v-for="(row, j) in g.rows" :key="j" class="line align-top">
                  <td class="py-2.5 pr-3 break-words">
                    {{ row.name }}
                    <span v-if="row.note" class="soft block text-sm tabular-nums">{{ row.note }}</span>
                  </td>
                  <td class="py-2.5 text-right whitespace-nowrap tabular-nums">{{ formatUAH(row.sum) }}</td>
                </tr>
              </tbody>
            </table>
            <p class="total mt-5 flex items-baseline justify-between gap-3 rounded-lg px-4 py-3">
              <span class="font-semibold">Разом</span>
              <span class="gold text-2xl font-semibold whitespace-nowrap tabular-nums sm:text-3xl">{{ formatUAH(v.total) }}</span>
            </p>
          </div>
        </article>

        <section v-if="offer.product" class="card flex items-center gap-4 p-4 sm:p-7">
          <button type="button" class="shrink-0 cursor-zoom-in" aria-label="Пам'ятник: на весь екран" @click="opened = { title: offer.product.name, url: offer.product.imageUrl }">
            <img :src="offer.product.imageUrl" alt="" class="aspect-[5/7] w-24 rounded-lg object-cover sm:w-32" loading="lazy" />
          </button>
          <div>
            <h2 class="soft text-sm">Пам'ятник із сайту</h2>
            <p class="text-lg font-semibold">{{ offer.product.name }}</p>
          </div>
        </section>

        <section v-if="offer.accessories.length" class="card p-4 sm:p-7">
          <h2 class="mb-4 text-xl font-semibold">Аксесуари</h2>
          <ul class="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            <li v-for="a in offer.accessories" :key="a.url" class="flex flex-col gap-2 text-sm">
              <button type="button" class="cursor-zoom-in" :aria-label="`${a.name}: на весь екран`" @click="opened = { title: a.name, url: a.url }">
                <img :src="a.url" alt="" class="aspect-square w-full rounded-lg object-cover" loading="lazy" />
              </button>
              {{ a.name }}
            </li>
          </ul>
        </section>
      </div>

      <footer class="foot">
        <div class="wrap flex flex-col gap-5 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex flex-col gap-2.5">
            <h2 class="text-xl font-semibold">Зв'язатися з нами</h2>
            <p v-if="offer.storeAddress" class="flex items-center gap-2"><MapPoint class="size-5 shrink-0" />{{ offer.storeAddress }}</p>
            <a :href="offer.site" target="_blank" rel="noopener" class="flex items-center gap-2 hover:underline"><Globe class="size-5 shrink-0" />{{ offer.site.replace(/^https?:\/\//, "") }}</a>
          </div>
        </div>
      </footer>
      <!-- Итог и звонок всегда под рукой: полоса прилипает к низу экрана -->
      <div class="call-bar sticky bottom-0">
        <div class="wrap flex flex-col gap-2 sm:items-end">
          <p v-if="variants[current]" class="flex items-baseline justify-between gap-4 leading-tight whitespace-nowrap sm:min-w-52">
            <span class="text-sm">{{ variants[current].title || "Разом" }}</span>
            <span class="text-xl font-semibold tabular-nums sm:text-2xl">{{ formatUAH(variants[current].total) }}</span>
          </p>
          <a v-if="offer.phone" :href="tel!" class="call flex items-center justify-center gap-2 rounded-lg px-6 py-3 font-semibold sm:min-w-52"><Phone class="size-5" />Зателефонувати</a>
        </div>
      </div>
    </template>

    <Dialog :open="!!opened" @update:open="(open) => !open && (opened = null)">
      <DialogContent class="grid h-[100dvh] max-h-none w-screen max-w-none place-items-center rounded-none border-0 bg-black p-3 text-white sm:max-w-none">
        <DialogTitle class="sr-only">{{ opened?.title }}</DialogTitle>
        <img
          v-if="opened"
          :src="opened.url"
          :alt="opened.title"
          class="h-[calc(100dvh-1.5rem)] w-full cursor-zoom-out object-contain"
          @click="opened = null"
        />
      </DialogContent>
    </Dialog>
  </main>
</template>

<style scoped>
/* Цвета сайта art-monolit.com.ua: камень и золото. Светлая или тёмная — по теме устройства клиента, от темы CRM не зависит. */
.offer {
  --gold: #8a6508;
  --page: #e9eaea;
  --card: #fff;
  --text: #1b1b19;
  --soft: #5d5d58;
  --line: #e3e3df;
  --total: #f7f1e1;
  background: var(--page);
  color: var(--text);
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  .offer {
    --gold: #e2b94b;
    --page: #121210;
    --card: #232320;
    --text: #f1f0ec;
    --soft: #b0afa7;
    --line: #3a3a35;
    --total: #332c19;
  }
}
.wrap {
  width: 100%;
  max-width: 72rem;
  margin-inline: auto;
  padding-inline: 1rem;
}
.bar,
.card {
  background: var(--card);
}
.card {
  border-radius: 12px;
}
.gold {
  color: var(--gold);
}
.soft {
  color: var(--soft);
}
.line {
  border-bottom: 1px solid var(--line);
}
.total {
  background: var(--total);
}
.foot {
  background: #1d1c19;
  color: #fff;
}
.call-bar {
  background: #1d1c19;
  color: #fff;
  padding-block: 0.75rem calc(0.75rem + env(safe-area-inset-bottom));
}
.call {
  background: #e2b94b;
  color: #1b1b19;
}
</style>
