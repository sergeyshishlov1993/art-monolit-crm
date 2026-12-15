<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { ApiUrl } from "@/services/api";
import { CheckCircle, Globe, Loader2, MapPoint, Phone, Telegram } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import IconLogo from "@/assets/icons/IconLogo.vue";
import { dateLocale, tr } from "@/i18n";

// Страница клиента по ссылке из заказа: этапы, макет (или логотип, пока макета нет), контакты. Без входа, без цен.
interface PublicOrder {
  orderNumber: string;
  name: string | null;
  createdAt: string;
  status: string | null;
  statusLabel: string;
  stages: { key: string; label: string; done: boolean }[];
  mockups: string[];
  installed: string[]; // фото с установки
  storeAddress: string | null;
  productUrl: string | null; // памятник на сайте, который выбрал менеджер
  phone: string | null;
  site: string;
  telegramBot: string | null; // имя бота для клиентов; null — не подключён
}

const route = useRoute();
const order = ref<PublicOrder | null>(null);
const state = ref<"loading" | "ok" | "missing">("loading");
// Кнопка «Получать статус в Telegram»: бот получает токен заказа через /start.
const telegramUrl = computed(() => order.value?.telegramBot && `https://t.me/${order.value.telegramBot}?start=${route.params.token}`);

onMounted(async () => {
  const res = await fetch(`${ApiUrl}/public/orders/${encodeURIComponent(String(route.params.token))}`).catch(() => null);
  if (res?.ok) {
    order.value = await res.json();
    document.title = tr("Заказ {0} — ART Monolit", [order.value!.orderNumber.toUpperCase()]);
  }
  state.value = res?.ok ? "ok" : "missing";
});
</script>

<template>
  <main class="bg-background text-foreground min-h-dvh px-4 py-8 sm:py-12">
    <div class="mx-auto flex max-w-2xl flex-col gap-6">
      <header class="flex flex-col gap-1">
        <IconLogo class="mb-3 h-14 w-auto self-start" aria-label="ART Monolit" role="img" />
        <h1 v-if="order" class="text-2xl font-semibold tracking-tight">{{ $t("Заказ №") }}{{ order.orderNumber.toUpperCase() }}</h1>
        <p v-if="order?.name" class="text-muted-foreground">{{ order.name }}</p>
      </header>

      <p v-if="state === 'loading'" class="text-muted-foreground flex items-center gap-2"><Loader2 class="size-5 animate-spin" />{{ $t("Загрузка…") }}</p>
      <p v-else-if="state === 'missing'" class="text-muted-foreground">{{ $t("Заказ не найден. Проверьте ссылку или свяжитесь с менеджером.") }}</p>

      <template v-else-if="order">
        <section class="bg-muted rounded-[18px] border p-5 sm:p-6">
          <h2 class="mb-1 text-sm font-medium">{{ $t("Сейчас") }}</h2>
          <p class="text-xl font-semibold">{{ $td(order.statusLabel) }}</p>
          <ol v-if="order.status !== 'cancelled'" class="mt-4 flex flex-col gap-2 text-sm">
            <li v-for="s in order.stages" :key="s.key" class="flex items-center gap-2" :class="!s.done && 'text-muted-foreground'">
              <CheckCircle v-if="s.done" class="text-success size-5 shrink-0" />
              <span v-else class="border-muted-foreground/40 m-0.5 size-4 shrink-0 rounded-full border" aria-hidden="true" />
              <span :class="s.key === order.status && 'font-medium'">{{ $td(s.label) }}</span>
            </li>
          </ol>
        </section>

        <section v-if="order.installed?.length" class="bg-muted rounded-[18px] border p-5 sm:p-6">
          <h2 class="mb-3 text-sm font-medium">{{ $t("Фото с установки") }}</h2>
          <div class="flex flex-col gap-3">
            <a v-for="url in order.installed" :key="url" :href="url" target="_blank" rel="noopener">
              <img :src="url" :alt="$t('Установленный памятник')" class="w-full rounded-xl border" loading="lazy" />
            </a>
          </div>
        </section>

        <section class="bg-muted rounded-[18px] border p-5 sm:p-6">
          <h2 class="mb-3 text-sm font-medium">{{ $t("Макет") }}</h2>
          <div v-if="order.mockups.length" class="flex flex-col gap-3">
            <a v-for="url in order.mockups" :key="url" :href="url" target="_blank" rel="noopener">
              <img :src="url" :alt="$t('Макет памятника')" class="w-full rounded-xl border" loading="lazy" />
            </a>
          </div>
          <div v-else class="bg-background flex flex-col items-center gap-3 rounded-xl border px-4 py-10 text-center">
            <IconLogo class="h-20 w-auto opacity-60" aria-hidden="true" />
            <p class="text-muted-foreground text-sm">{{ $t("Макет готовится — он появится здесь.") }}</p>
          </div>
          <Button v-if="order.productUrl" as="a" :href="order.productUrl" target="_blank" rel="noopener" variant="outline" class="mt-3 w-full">
            <Globe />{{ $t("Ваш памятник на сайте") }}
          </Button>
        </section>

        <Button v-if="telegramUrl" as="a" :href="telegramUrl" target="_blank" rel="noopener" class="h-11">
          <Telegram />{{ $t("Получать статус в Telegram") }}
        </Button>

        <section class="bg-muted flex flex-col gap-3 rounded-[18px] border p-5 text-sm sm:p-6">
          <h2 class="font-medium">{{ $t("Связаться с нами") }}</h2>
          <a v-if="order.phone" :href="`tel:${order.phone.replace(/[^\d+]/g, '')}`" class="flex items-center gap-2 hover:underline">
            <Phone class="text-muted-foreground size-5 shrink-0" />{{ order.phone }}
          </a>
          <p v-if="order.storeAddress" class="flex items-center gap-2"><MapPoint class="text-muted-foreground size-5 shrink-0" />{{ order.storeAddress }}</p>
          <a :href="order.site" target="_blank" rel="noopener" class="flex items-center gap-2 hover:underline">
            <Globe class="text-muted-foreground size-5 shrink-0" />{{ order.site.replace(/^https?:\/\//, "") }}
          </a>
        </section>

        <p class="text-muted-foreground text-xs">{{ $t("Заказ создан") }} {{ new Date(order.createdAt).toLocaleDateString(dateLocale) }}.</p>
      </template>
    </div>
  </main>
</template>
