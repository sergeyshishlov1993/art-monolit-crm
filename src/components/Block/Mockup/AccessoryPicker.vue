<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { Check } from "@/lib/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchAccessories } from "@/services/mockupVariants";
import type { SiteAccessory } from "@/services/mockupDrafts";

// Аксессуары с сайта миниатюрами: для ИИ-фото и предложения клиенту.
const props = defineProps<{ max: number; disabled?: boolean }>();
const picked = defineModel<SiteAccessory[]>({ required: true });

const catalog = ref<SiteAccessory[]>([]);
const loading = ref(true);
onMounted(async () => {
  try {
    catalog.value = await fetchAccessories();
  } catch (error) {
    console.error("Ошибка загрузки аксессуаров:", error);
  } finally {
    loading.value = false;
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
  <div v-if="loading || items.length" class="@container flex flex-col gap-2 text-sm">
    {{ $t("Аксессуары") }} {{ picked.length ? `· ${picked.length}` : "" }}
    <div class="grid grid-cols-4 gap-1.5 @md:grid-cols-6 @xl:grid-cols-8">
      <template v-if="loading"><Skeleton v-for="i in 14" :key="i" class="aspect-square rounded-lg" /></template>
      <button
        v-for="a in loading ? [] : items"
        :key="a.url"
        type="button"
        :title="a.name"
        :aria-label="a.name"
        :aria-pressed="has(a)"
        :disabled="disabled"
        class="bg-muted/40 relative aspect-square overflow-hidden rounded-lg border-2 transition-colors"
        :class="has(a) ? 'border-primary' : 'border-transparent'"
        @click="toggle(a)"
      >
        <img :src="a.url" alt="" class="size-full object-cover" loading="lazy" />
        <span v-if="has(a)" class="bg-primary text-primary-foreground absolute top-1 right-1 grid size-5 place-items-center rounded-full"><Check class="size-3.5" /></span>
      </button>
    </div>
  </div>
</template>
