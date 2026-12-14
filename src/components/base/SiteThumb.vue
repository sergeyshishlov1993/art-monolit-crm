<template>
  <a
    v-if="thumb"
    :href="href ?? thumb.imageUrl"
    target="_blank"
    rel="noopener"
    :title="thumb.title"
    class="bg-muted block shrink-0 overflow-hidden rounded-md"
    :class="{ sm: 'size-10', md: 'size-24', lg: 'h-64 w-48' }[size ?? 'sm']"
    @click.stop
  >
    <img :src="thumb.imageUrl" :alt="thumb.title" loading="lazy" class="size-full object-contain" />
  </a>
</template>

<script lang="ts">
import { ApiUrl } from "@/services/api";

type Thumb = { title: string; imageUrl: string };
const SITE = /https:\/\/(www\.)?art-monolit\.com\.ua\/catalog\/[^\s"'<>]+/;

// Ссылка на товар сайта внутри текста (в просчёте из заявки она в примечании).
export const siteLinkIn = (text?: string | null) => text?.match(SITE)?.[0] ?? null;

// Один запрос на ссылку на всю вкладку: в списке один товар встречается много раз.
const cache = new Map<string, Promise<Thumb | null>>();
const load = (url: string) => {
  if (!cache.has(url)) {
    cache.set(
      url,
      fetch(`${ApiUrl}/site-products/thumb?url=${encodeURIComponent(url)}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("accessToken")}` },
      })
        .then((r) => (r.ok ? (r.json() as Promise<Thumb>) : null))
        .catch(() => null),
    );
  }
  return cache.get(url)!;
};
</script>

<script setup lang="ts">
import { ref, watchEffect } from "vue";

// Фото памятника с сайта: imageUrl уже известен (товар из заявки) или достаём по ссылке на каталог сайта.
// Нет фото, чужая ссылка, сайт не ответил — ничего не показываем.
const props = defineProps<{ url?: string | null; imageUrl?: string | null; title?: string | null; size?: "sm" | "md" | "lg" }>();

const thumb = ref<Thumb | null>(null);
const href = ref<string | null>(null);
watchEffect(async () => {
  href.value = siteLinkIn(props.url);
  if (props.imageUrl) return void (thumb.value = { title: props.title ?? "", imageUrl: props.imageUrl });
  const url = href.value;
  thumb.value = null;
  if (!url) return;
  const result = await load(url);
  if (href.value === url) thumb.value = result;
});
</script>
