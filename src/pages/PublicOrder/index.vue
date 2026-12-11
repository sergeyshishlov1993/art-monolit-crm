<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { ApiUrl } from "@/services/api";
import { CheckCircle, Loader2 } from "@/lib/icons";

// Страница клиента по ссылке из заказа: этапы и макет. Без входа, без цен.
interface PublicOrder {
  orderNumber: string;
  name: string | null;
  createdAt: string;
  status: string | null;
  statusLabel: string;
  stages: { key: string; label: string; done: boolean }[];
  mockups: string[];
}

const route = useRoute();
const order = ref<PublicOrder | null>(null);
const state = ref<"loading" | "ok" | "missing">("loading");

onMounted(async () => {
  const res = await fetch(`${ApiUrl}/public/orders/${encodeURIComponent(String(route.params.token))}`).catch(() => null);
  if (res?.ok) {
    order.value = await res.json();
    document.title = `Заказ ${order.value!.orderNumber.toUpperCase()} — ART Monolit`;
  }
  state.value = res?.ok ? "ok" : "missing";
});
</script>

<template>
  <main class="bg-background text-foreground min-h-dvh px-4 py-8 sm:py-12">
    <div class="mx-auto flex max-w-2xl flex-col gap-6">
      <header class="flex flex-col gap-1">
        <span class="text-muted-foreground text-sm">ART Monolit</span>
        <h1 v-if="order" class="text-2xl font-semibold tracking-tight">Заказ №{{ order.orderNumber.toUpperCase() }}</h1>
        <p v-if="order?.name" class="text-muted-foreground">{{ order.name }}</p>
      </header>

      <p v-if="state === 'loading'" class="text-muted-foreground flex items-center gap-2"><Loader2 class="size-5 animate-spin" />Загрузка…</p>
      <p v-else-if="state === 'missing'" class="text-muted-foreground">Заказ не найден. Проверьте ссылку или свяжитесь с менеджером.</p>

      <template v-else-if="order">
        <section class="bg-muted rounded-[18px] border p-5 sm:p-6">
          <h2 class="mb-1 text-sm font-medium">Сейчас</h2>
          <p class="text-xl font-semibold">{{ order.statusLabel }}</p>
          <ol v-if="order.status !== 'cancelled'" class="mt-4 flex flex-col gap-2 text-sm">
            <li v-for="s in order.stages" :key="s.key" class="flex items-center gap-2" :class="!s.done && 'text-muted-foreground'">
              <CheckCircle v-if="s.done" class="text-success size-5 shrink-0" />
              <span v-else class="border-muted-foreground/40 m-0.5 size-4 shrink-0 rounded-full border" aria-hidden="true" />
              <span :class="s.key === order.status && 'font-medium'">{{ s.label }}</span>
            </li>
          </ol>
        </section>

        <section v-if="order.mockups.length" class="bg-muted rounded-[18px] border p-5 sm:p-6">
          <h2 class="mb-3 text-sm font-medium">Макет</h2>
          <div class="flex flex-col gap-3">
            <a v-for="url in order.mockups" :key="url" :href="url" target="_blank" rel="noopener">
              <img :src="url" alt="Макет памятника" class="w-full rounded-xl border" loading="lazy" />
            </a>
          </div>
        </section>

        <p class="text-muted-foreground text-xs">Заказ создан {{ new Date(order.createdAt).toLocaleDateString("ru") }}. Вопросы — вашему менеджеру.</p>
      </template>
    </div>
  </main>
</template>
