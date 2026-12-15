<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { fetchSiteProducts } from "@/services/mockupVariants";
import type { SiteAccessory } from "@/services/mockupDrafts";

// Аксессуары с сайта миниатюрами: для ИИ-фото и предложения клиенту.
const props = defineProps<{ max: number; disabled?: boolean }>();
const picked = defineModel<SiteAccessory[]>({ required: true });

const catalog = ref<SiteAccessory[]>([]);
onMounted(async () => {
  try {
    const { products } = await fetchSiteProducts({ category: "accessories", search: "", page: 1 });
    catalog.value = products.map((p) => ({ name: p.name, url: p.imageUrl }));
  } catch (error) {
    console.error("Ошибка загрузки аксессуаров:", error);
  }
});

const has = (a: SiteAccessory) => picked.value.some((p) => p.url === a.url);
// Выбранные раньше, но пропавшие из каталога, тоже показываем — иначе их не снять
const items = computed(() => [...picked.value.filter((p) => !catalog.value.some((c) => c.url === p.url)), ...catalog.value]);
function toggle(a: SiteAccessory) {
  if (has(a)) picked.value = picked.value.filter((p) => p.url !== a.url);
  else if (picked.value.length < props.max) picked.value = [...picked.value, a];
}
</script>

<template>
  <div v-if="items.length" class="@container flex flex-col gap-2 text-sm">
    Аксессуары {{ picked.length ? `· ${picked.length}` : "" }}
    <div class="grid grid-cols-4 gap-1.5 @md:grid-cols-6 @xl:grid-cols-8">
      <button
        v-for="a in items"
        :key="a.url"
        type="button"
        :title="a.name"
        :aria-label="a.name"
        :aria-pressed="has(a)"
        :disabled="disabled"
        class="bg-muted/40 aspect-square overflow-hidden rounded-lg border-2 transition-colors"
        :class="has(a) ? 'border-primary' : 'border-transparent'"
        @click="toggle(a)"
      >
        <img :src="a.url" alt="" class="size-full object-cover" loading="lazy" />
      </button>
    </div>
  </div>
</template>
