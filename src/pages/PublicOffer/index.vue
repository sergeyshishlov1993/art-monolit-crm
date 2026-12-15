<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { ApiUrl } from "@/services/api";
import { Globe, Loader2, MapPoint, Phone } from "@/lib/icons";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import IconLogo from "@/assets/icons/IconLogo.vue";
import type { PublicOffer } from "@/services/offers";
import { formatMoney, formatUAH } from "@/utils/money";

// Предложение клиенту по ссылке из просчёта: картинки, таблица цен, контакты. Без входа.
// Тексты — на украинском, для клиента; названия позиций — как в просчёте.
const route = useRoute();
const offer = ref<PublicOffer | null>(null);
const state = ref<"loading" | "ok" | "missing">("loading");

// Клик по картинке открывает её на весь экран здесь же.
const opened = ref<{ title: string; url: string } | null>(null);

// Картинки рядом и одного размера (пропорции макета), лишнее обрезается; целиком — на весь экран.
const pictures = computed(() =>
  offer.value
    ? [
        ...(offer.value.product ? [{ title: "Пам'ятник", note: offer.value.product.name, url: offer.value.product.imageUrl }] : []),
        ...offer.value.mockups.map((url) => ({ title: "Попередній макет", note: "", url })),
        ...offer.value.photos.map((url) => ({ title: "Як це виглядатиме", note: "Візуалізація: на місці вигляд може трохи відрізнятися.", url })),
      ]
    : [],
);
const groups = computed(() =>
  offer.value
    ? [
        {
          title: "Матеріали",
          rows: offer.value.materials.map((m) => ({ name: m.name, note: m.quantity === 1 ? "" : `${formatMoney(m.quantity)} × ${formatUAH(m.price)}`, sum: m.sum })),
        },
        { title: "Роботи", rows: offer.value.works.map((w) => ({ ...w, note: "" })) },
        { title: "Послуги", rows: offer.value.services.map((s) => ({ ...s, note: "" })) },
      ].filter((g) => g.rows.length)
    : [],
);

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
  <main class="bg-background text-foreground min-h-dvh px-4 py-8 sm:py-12">
    <div class="mx-auto flex max-w-6xl flex-col gap-6">
      <header class="flex flex-col gap-1">
        <IconLogo class="mb-3 h-14 w-auto self-start" aria-label="ART Monolit" role="img" />
        <h1 v-if="offer" class="text-2xl font-semibold tracking-tight">Пропозиція №{{ offer.number }}</h1>
        <p v-if="offer?.name" class="text-muted-foreground">{{ offer.name }}</p>
      </header>

      <p v-if="state === 'loading'" class="text-muted-foreground flex items-center gap-2"><Loader2 class="size-5 animate-spin" />Завантаження…</p>
      <p v-else-if="state === 'missing'" class="text-muted-foreground">Пропозицію не знайдено. Перевірте посилання або зв'яжіться з менеджером.</p>

      <template v-else-if="offer">
        <!-- Компьютер: слева картинки, справа цена и контакты; телефон: всё по порядку -->
        <div class="grid gap-6 lg:items-start" :class="(pictures.length > 0 || offer.accessories.length > 0) && 'lg:grid-cols-[minmax(0,1fr)_24rem]'">
          <div class="contents lg:flex lg:flex-col lg:gap-6">
            <section v-if="pictures.length" class="bg-muted grid gap-3 rounded-[18px] border p-3 sm:gap-5 sm:p-6" :class="pictures.length > 1 && 'grid-cols-2'">
              <figure v-for="p in pictures" :key="p.url" class="flex min-w-0 flex-col gap-2">
                <figcaption class="text-sm font-medium">{{ p.title }}</figcaption>
                <button type="button" class="cursor-zoom-in" :aria-label="`${p.title}: на весь екран`" @click="opened = p">
                  <img :src="p.url" alt="" class="aspect-[5/7] w-full rounded-xl border object-cover" loading="lazy" />
                </button>
                <p v-if="p.note" class="text-muted-foreground text-xs">{{ p.note }}</p>
              </figure>
            </section>

            <section v-if="offer.accessories.length" class="order-last bg-muted rounded-[18px] border p-5 sm:p-6">
              <h2 class="mb-3 text-sm font-medium">Аксесуари</h2>
              <ul class="grid grid-cols-3 gap-3 sm:grid-cols-4">
                <li v-for="a in offer.accessories" :key="a.url" class="flex flex-col gap-1.5 text-xs">
                  <button type="button" class="cursor-zoom-in" :aria-label="`${a.name}: на весь екран`" @click="opened = { title: a.name, url: a.url }">
                    <img :src="a.url" alt="" class="aspect-square w-full rounded-xl border object-cover" loading="lazy" />
                  </button>
                  {{ a.name }}
                </li>
              </ul>
            </section>
          </div>

          <div class="flex flex-col gap-6 lg:sticky lg:top-8">
            <section class="bg-muted rounded-[18px] border p-5 sm:p-6">
              <h2 class="mb-3 text-sm font-medium">Вартість</h2>
              <table class="w-full text-sm">
                <tbody v-for="g in groups" :key="g.title">
                  <tr>
                    <th colspan="2" scope="rowgroup" class="text-muted-foreground pt-3 pb-1 text-left text-xs font-medium">{{ g.title }}</th>
                  </tr>
                  <tr v-for="(row, i) in g.rows" :key="i" class="border-b align-top">
                    <td class="py-2 pr-3 break-words">
                      {{ row.name }}
                      <span v-if="row.note" class="text-muted-foreground block text-xs tabular-nums">{{ row.note }}</span>
                    </td>
                    <td class="py-2 text-right whitespace-nowrap tabular-nums">{{ formatUAH(row.sum) }}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row" class="pt-4 text-left text-base font-semibold">Разом</th>
                    <td class="text-success pt-4 text-right text-xl font-semibold whitespace-nowrap tabular-nums">{{ formatUAH(offer.total) }}</td>
                  </tr>
                </tfoot>
              </table>
            </section>

            <section class="bg-muted flex flex-col gap-3 rounded-[18px] border p-5 text-sm sm:p-6">
              <h2 class="font-medium">Зв'язатися з нами</h2>
              <a v-if="offer.phone" :href="`tel:${offer.phone.replace(/[^\d+]/g, '')}`" class="flex items-center gap-2 hover:underline">
                <Phone class="text-muted-foreground size-5 shrink-0" />{{ offer.phone }}
              </a>
              <p v-if="offer.storeAddress" class="flex items-center gap-2"><MapPoint class="text-muted-foreground size-5 shrink-0" />{{ offer.storeAddress }}</p>
              <a :href="offer.site" target="_blank" rel="noopener" class="flex items-center gap-2 hover:underline">
                <Globe class="text-muted-foreground size-5 shrink-0" />{{ offer.site.replace(/^https?:\/\//, "") }}
              </a>
            </section>
          </div>
        </div>

        <p class="text-muted-foreground text-xs">Пропозиція від {{ new Date(offer.publishedAt).toLocaleDateString("uk") }}.</p>
      </template>
    </div>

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
