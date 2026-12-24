<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { Check } from "@/lib/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchAccessories, fetchLandscaping, fetchLandscapingItems } from "@/services/mockupVariants";
import type { SiteAccessory } from "@/services/mockupDrafts";
import { tr } from "@/i18n";

// Картинки с сайта миниатюрами: аксессуары для ИИ-фото и предложения клиенту.
// landscaping — ещё подкатегории «Благоустрою» (плиты, ограды, майданчики), только для ИИ-фото.
// bare — без своего заголовка (заголовок у свёрнутого блока вокруг).
const props = defineProps<{ max: number; disabled?: boolean; landscaping?: boolean; bare?: boolean }>();
const picked = defineModel<SiteAccessory[]>({ required: true });

const tabs = ref([{ key: "accessories", label: tr("Аксессуары") }]);
const tab = ref("accessories");
const catalogs = ref<Record<string, SiteAccessory[]>>({});
const loading = ref(true);
async function load(key: string) {
  if (catalogs.value[key]) return;
  loading.value = true;
  try {
    catalogs.value[key] = await (key === "accessories" ? fetchAccessories() : fetchLandscapingItems(key));
  } catch (error) {
    console.error("Ошибка загрузки картинок с сайта:", error);
  } finally {
    loading.value = false;
  }
}
onMounted(async () => {
  load("accessories");
  if (!props.landscaping) return;
  try {
    tabs.value = [...tabs.value, ...(await fetchLandscaping()).map((c) => ({ key: c.slug, label: c.name }))];
  } catch (error) {
    console.error("Ошибка загрузки благоустройства:", error);
  }
});
watch(tab, load);

const has = (a: SiteAccessory) => picked.value.some((p) => p.url === a.url);
const countIn = (key: string) => (catalogs.value[key] ?? []).filter(has).length;
// Выбранные раньше, но пропавшие из каталогов, показываем среди аксессуаров — иначе их не снять
const lost = computed(() => picked.value.filter((p) => !Object.values(catalogs.value).some((list) => list.some((c) => c.url === p.url))));
const items = computed(() => [...(tab.value === "accessories" && !loading.value ? lost.value : []), ...(catalogs.value[tab.value] ?? [])]);
function toggle(a: SiteAccessory) {
  if (has(a)) picked.value = picked.value.filter((p) => p.url !== a.url);
  else if (picked.value.length < props.max) picked.value = [...picked.value, a];
}
</script>

<template>
  <div v-if="loading || items.length || tabs.length > 1" class="@container flex flex-col gap-2 text-sm">
    <span v-if="!bare">{{ landscaping ? $t("С сайта") : $t("Аксессуары") }} {{ picked.length ? `· ${picked.length} / ${max}` : "" }}</span>
    <div v-if="tabs.length > 1" class="flex flex-wrap gap-1.5" role="tablist">
      <button
        v-for="t in tabs"
        :key="t.key"
        type="button"
        role="tab"
        :aria-selected="tab === t.key"
        class="rounded-lg px-2.5 py-1 text-xs transition-colors"
        :class="tab === t.key ? 'bg-primary text-primary-foreground' : 'bg-muted/60 hover:bg-muted'"
        @click="tab = t.key"
      >
        {{ t.label }}<span v-if="countIn(t.key)"> · {{ countIn(t.key) }}</span>
      </button>
    </div>
    <div class="grid grid-cols-4 gap-1.5 @md:grid-cols-6 @xl:grid-cols-8">
      <template v-if="loading && !items.length"><Skeleton v-for="i in 8" :key="i" class="aspect-square rounded-lg" /></template>
      <button
        v-for="a in items"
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
    <p v-if="!loading && !items.length" class="text-muted-foreground text-xs">{{ $t("В этом разделе на сайте пока пусто.") }}</p>
  </div>
</template>
