<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { Check, Loader2, Plus, X } from "@/lib/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchAccessories, fetchLandscaping, fetchLandscapingItems } from "@/services/mockupVariants";
import { addResource, deleteResource, fetchResources, uploadDraftPhoto } from "@/services/mockupDrafts";
import type { MockupResource, SiteAccessory } from "@/services/mockupDrafts";
import { confirmDelete } from "@/services/confirm";
import { tr } from "@/i18n";

// Картинки миниатюрами: аксессуары с сайта для ИИ-фото и предложения клиенту.
// landscaping — режим ИИ-фото: ещё подкатегории «Благоустрою» (плиты, ограды, майданчики)
// и «Свои» — картинки, загруженные в CRM руками (общие для всех, раздел ресурсов kind=ai).
// bare — без своего заголовка (заголовок у свёрнутого блока вокруг).
const props = defineProps<{ max: number; disabled?: boolean; landscaping?: boolean; bare?: boolean }>();
const picked = defineModel<SiteAccessory[]>({ required: true });

const OWN = "own";
const tabs = ref([{ key: "accessories", label: tr("Аксессуары") }]);
const own = ref<MockupResource[]>([]);
const toItem = (r: MockupResource): SiteAccessory => ({ name: r.name, url: r.url });
const tab = ref("accessories");
const catalogs = ref<Record<string, SiteAccessory[]>>({});
const loading = ref(true);
async function load(key: string) {
  if (catalogs.value[key]) return;
  loading.value = true;
  try {
    if (key === OWN) {
      own.value = await fetchResources("ai");
      catalogs.value[OWN] = own.value.map(toItem);
    } else catalogs.value[key] = await (key === "accessories" ? fetchAccessories() : fetchLandscapingItems(key));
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
    tabs.value = [...tabs.value, ...(await fetchLandscaping()).map((c) => ({ key: c.slug, label: c.name })), { key: OWN, label: tr("Свои") }];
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
// Своя картинка: в хранилище, в общий раздел и сразу в выбор.
const uploading = ref(false);
async function upload(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  uploading.value = true;
  try {
    const { key } = await uploadDraftPhoto(file, undefined, "resources");
    const resource = await addResource({ kind: "ai", fileKey: key, name: file.name.replace(/\.[^.]+$/, "").slice(0, 120) || tr("Картинка") });
    own.value = [resource, ...own.value];
    catalogs.value[OWN] = own.value.map(toItem);
    if (picked.value.length < props.max) picked.value = [...picked.value, toItem(resource)];
  } catch (error) {
    console.error("Ошибка загрузки своей картинки:", error);
    toast.error(tr("Не удалось загрузить картинку"));
  } finally {
    uploading.value = false;
  }
}
const ownOf = (a: SiteAccessory) => (tab.value === OWN ? own.value.find((r) => r.url === a.url && r.mine) : undefined);
function forget(r: MockupResource) {
  confirmDelete(tr("Удалить картинку «{0}» для всех?", [r.name]), async () => {
    try {
      await deleteResource(r.id);
      own.value = own.value.filter((x) => x.id !== r.id);
      catalogs.value[OWN] = own.value.map(toItem);
      picked.value = picked.value.filter((p) => p.url !== r.url);
    } catch (error) {
      console.error("Ошибка удаления картинки:", error);
    }
  });
}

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
      <label
        v-if="tab === OWN"
        class="bg-muted/40 hover:bg-muted text-muted-foreground grid aspect-square cursor-pointer place-items-center rounded-lg border-2 border-dashed text-center text-[11px] leading-tight"
        :class="(uploading || disabled) && 'pointer-events-none opacity-60'"
      >
        <input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" :disabled="uploading || disabled" @change="upload" />
        <span class="flex flex-col items-center gap-1"><Loader2 v-if="uploading" class="size-4 animate-spin" /><Plus v-else class="size-4" />{{ $t("Загрузить") }}</span>
      </label>
      <template v-if="loading && !items.length"><Skeleton v-for="i in 8" :key="i" class="aspect-square rounded-lg" /></template>
      <div v-for="a in items" :key="a.url" class="relative">
      <button
        type="button"
        :title="a.name"
        :aria-label="a.name"
        :aria-pressed="has(a)"
        :disabled="disabled"
        class="bg-muted/40 relative aspect-square w-full overflow-hidden rounded-lg border-2 transition-colors"
        :class="has(a) ? 'border-primary' : 'border-transparent'"
        @click="toggle(a)"
      >
        <img :src="a.url" alt="" class="size-full object-cover" loading="lazy" />
        <span v-if="has(a)" class="bg-primary text-primary-foreground absolute top-1 right-1 grid size-5 place-items-center rounded-full"><Check class="size-3.5" /></span>
      </button>
      <button
        v-if="ownOf(a)"
        type="button"
        class="bg-background/80 hover:text-destructive absolute bottom-1 left-1 grid size-5 place-items-center rounded-full"
        :aria-label="$t('Удалить картинку «{0}» для всех?', [a.name])"
        @click="forget(ownOf(a)!)"
      >
        <X class="size-3" />
      </button>
      </div>
    </div>
    <p v-if="!loading && !items.length && tab !== OWN" class="text-muted-foreground text-xs">{{ $t("В этом разделе на сайте пока пусто.") }}</p>
    <p v-if="tab === OWN && !loading && !items.length" class="text-muted-foreground text-xs">{{ $t("Загрузите свою картинку: ограду, плитку или вазу, которых нет на сайте.") }}</p>
  </div>
</template>
