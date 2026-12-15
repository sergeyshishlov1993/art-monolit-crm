<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { ApiUrl } from "@/services/api";
import { Globe, Loader2, MapPoint, Phone } from "@/lib/icons";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import IconLogo from "@/assets/icons/IconLogo.vue";
import type { PublicOffer } from "@/services/offers";
import { formatMoney, formatUAH } from "@/utils/money";

// Предложение клиенту по ссылке из просчёта: карточка на каждый вариант (картинки, цены, итог), аксессуары, контакты. Без входа.
// Тексты — на украинском, для клиента; названия позиций — как в просчёте. Вид всегда светлый с золотом, как сайт компании.
const route = useRoute();
const offer = ref<PublicOffer | null>(null);
const state = ref<"loading" | "ok" | "missing">("loading");

// Клик по картинке открывает её на весь экран здесь же.
const opened = ref<{ title: string; url: string } | null>(null);

// Картинки рядом и одного размера (пропорции макета), лишнее обрезается; целиком — на весь экран.
const variants = computed(() =>
  (offer.value?.variants ?? []).map((v, i) => ({
    title: offer.value!.variants.length > 1 ? `Варіант ${i + 1}` : "",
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
const hero = computed(() => variants.value.find((v) => v.hasPhoto)?.pictures[0].url);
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
          <span class="gold text-sm font-semibold tracking-[0.12em] whitespace-nowrap">ART MONOLIT</span>
        </div>
        <a v-if="offer?.phone" :href="tel!" class="flex items-center gap-2 font-semibold whitespace-nowrap tabular-nums"><Phone class="gold size-5 shrink-0" />{{ offer.phone }}</a>
      </div>
    </header>

    <p v-if="state === 'loading'" class="wrap soft flex items-center gap-2 py-12"><Loader2 class="size-5 animate-spin" />Завантаження…</p>
    <p v-else-if="state === 'missing'" class="wrap soft py-12">Пропозицію не знайдено. Перевірте посилання або зв'яжіться з менеджером.</p>

    <template v-else-if="offer">
      <section class="hero" :class="hero && 'hero-photo'">
        <img v-if="hero" :src="hero" alt="" class="hero-img" />
        <div class="wrap relative flex flex-col gap-2 py-8 sm:py-12">
          <p class="text-sm">Пропозиція №{{ offer.number }} від {{ new Date(offer.publishedAt).toLocaleDateString("uk") }}</p>
          <h1 class="text-3xl leading-tight font-semibold text-balance sm:text-5xl">{{ offer.name || "Ваша пропозиція" }}</h1>
          <p v-if="variants.length > 1" class="text-lg">{{ countText(variants.length) }}</p>
        </div>
      </section>

      <div class="wrap flex flex-col gap-6 py-6 sm:gap-8 sm:py-10">
        <article v-for="(v, i) in variants" :key="i" class="card grid gap-5 p-4 sm:p-7" :class="v.pictures.length > 0 && 'lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-9'">
          <h2 v-if="v.title" class="gold col-span-full text-2xl font-semibold">{{ v.title }}</h2>
          <div v-if="v.pictures.length" class="flex flex-col gap-3">
            <div class="grid gap-3 sm:gap-4" :class="v.pictures.length > 1 ? 'grid-cols-2' : 'max-w-md'">
              <figure v-for="p in v.pictures" :key="p.url" class="flex min-w-0 flex-col gap-2">
                <button type="button" class="cursor-zoom-in" :aria-label="`${p.title}: на весь екран`" @click="opened = p">
                  <img :src="p.url" alt="" class="aspect-[5/7] w-full rounded-lg border border-black/10 object-cover" loading="lazy" />
                </button>
                <figcaption class="soft text-sm">{{ p.title }}</figcaption>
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
          <a v-if="offer.phone" :href="tel!" class="call flex items-center justify-center gap-2 rounded-lg px-6 py-3.5 font-semibold whitespace-nowrap"><Phone class="size-5" />Зателефонувати</a>
        </div>
      </footer>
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
/* Цвета сайта art-monolit.com.ua: светлый камень и золото, от темы CRM не зависят. */
.offer {
  --gold: #8a6508;
  background: #e9eaea;
  color: #1b1b19;
  color-scheme: light;
}
.wrap {
  width: 100%;
  max-width: 72rem;
  margin-inline: auto;
  padding-inline: 1rem;
}
.bar,
.card {
  background: #fff;
}
.card {
  border-radius: 12px;
}
.gold {
  color: var(--gold);
}
.soft {
  color: #5d5d58;
}
.line {
  border-bottom: 1px solid #e3e3df;
}
.total {
  background: #f7f1e1;
}
.hero,
.foot {
  background: #1d1c19;
  color: #fff;
}
.hero-photo {
  position: relative;
  display: flex;
  align-items: flex-end;
  min-height: min(56vh, 460px);
}
.hero-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.hero-photo::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, rgb(0 0 0 / 0.82), rgb(0 0 0 / 0.1) 75%);
}
.hero-photo .wrap {
  z-index: 1;
}
/* Широкий экран: вертикальное фото справа, иначе видна только его середина */
@media (min-width: 1024px) {
  .hero-photo {
    align-items: center;
  }
  .hero-photo .wrap {
    padding-right: 50%;
  }
  .hero-img {
    left: auto;
    width: 48%;
  }
  .hero-photo::after {
    background: linear-gradient(to right, #1d1c19 52%, rgb(29 28 25 / 0) 75%);
  }
}
.call {
  background: #e2b94b;
  color: #1b1b19;
}
</style>
