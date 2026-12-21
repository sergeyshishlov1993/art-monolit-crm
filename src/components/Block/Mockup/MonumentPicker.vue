<script setup lang="ts">
import { nextTick, ref, watch } from "vue";
import { useDebounceFn, useInfiniteScroll } from "@vueuse/core";
import { Loader2 } from "@/lib/icons";
import { Input } from "@/components/ui/input";
import PickTile from "@/components/Block/Mockup/PickTile.vue";
import ResourceList from "@/components/Block/Mockup/ResourceList.vue";
import { fetchSiteProducts } from "@/services/mockupVariants";
import { VARIANT_CATEGORIES } from "@/utils/mockup";
import type { SiteProduct, VariantCategory } from "@/utils/mockup";

// Выбор памятника: с сайта или загруженный в CRM (работает и когда сайт лежит). Прокручивается внутри себя.
defineProps<{ activeId?: string; loadingId?: string | null }>();
const emit = defineEmits<{ pick: [product: SiteProduct]; removed: [id: string] }>();

const source = ref<"site" | "own">("site");
const own = ref<InstanceType<typeof ResourceList>>();
// «Заменить»: сразу выбрать файл, загруженный памятник встанет вместо текущего
defineExpose({
  openFile: async () => {
    source.value = "own";
    await nextTick();
    own.value?.openFile();
  },
});

// Памятники с сайта: категория, поиск и подгрузка следующей страницы при прокрутке до конца.
const category = ref<VariantCategory>("single");
const search = ref("");
const siteProducts = ref<SiteProduct[]>([]);
const siteLoading = ref(false);
const siteFailed = ref(false);
const hasMore = ref(true);
let page = 0;
let request = 0; // ответ на устаревший запрос (сменили категорию или поиск) выбрасываем

async function loadMore() {
  if (siteLoading.value || !hasMore.value) return;
  const id = ++request;
  siteLoading.value = true;
  siteFailed.value = false;
  try {
    const res = await fetchSiteProducts({ category: category.value, search: search.value, page: page + 1 });
    if (id !== request) return;
    siteProducts.value.push(...res.products);
    hasMore.value = res.hasMore;
    page++;
  } catch (error) {
    if (id !== request) return;
    console.error("Ошибка загрузки каталога сайта:", error);
    siteFailed.value = true;
    hasMore.value = false;
  } finally {
    if (id === request) siteLoading.value = false;
  }
}

function reloadCatalog() {
  request++;
  siteProducts.value = [];
  siteLoading.value = false;
  hasMore.value = true;
  page = 0;
  loadMore();
}
// Не догрузилась следующая страница — продолжаем с неё, показанное не теряем.
function retry() {
  hasMore.value = true;
  loadMore();
}
watch(category, reloadCatalog);
watch(search, useDebounceFn(reloadCatalog, 350));

// Докрутили до конца списка (или он не заполняет колонку) — грузим ещё.
const root = ref<HTMLElement>();
useInfiniteScroll(root, loadMore, {
  distance: 300,
  canLoadMore: () => hasMore.value && source.value === "site",
});
</script>

<template>
  <div ref="root" class="flex min-h-0 flex-col gap-3 overflow-y-auto">
    <div class="bg-secondary flex shrink-0 gap-1 rounded-xl p-1" role="tablist" :aria-label="$t('Откуда памятник')">
      <button
        v-for="(label, key) in { site: $t('С сайта'), own: $t('Загруженные') }"
        :key="key"
        type="button"
        role="tab"
        :aria-selected="source === key"
        class="flex-1 rounded-lg px-1 py-1.5 text-xs transition-colors"
        :class="source === key ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'"
        @click="source = key"
      >
        {{ label }}
      </button>
    </div>

    <ResourceList
      v-if="source === 'own'"
      ref="own"
      kind="monument"
      :active-id="activeId"
      :loading-id="loadingId"
      @pick="(r) => emit('pick', { id: r.id, name: r.name, imageUrl: r.url })"
      @removed="emit('removed', $event)"
    />
    <template v-else>
      <div class="flex flex-wrap gap-1" role="tablist" :aria-label="$t('Категории памятников')">
        <button
          v-for="(label, key) in VARIANT_CATEGORIES"
          :key="key"
          type="button"
          role="tab"
          :aria-selected="category === key"
          class="rounded-full border px-3 py-1 text-xs transition-colors"
          :class="category === key ? 'bg-primary text-primary-foreground border-primary' : 'hover:border-foreground/30'"
          @click="category = key"
        >
          {{ $td(label) }}
        </button>
      </div>
      <Input v-model="search" type="search" class="shrink-0" :placeholder="$t('Поиск: номер или название')" :aria-label="$t('Поиск памятника')" />
      <div class="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2">
        <PickTile
          v-for="p in siteProducts"
          :key="p.id"
          :name="p.name"
          :image-url="p.imageUrl"
          :active="activeId === p.id"
          :loading="loadingId === p.id"
          :disabled="!!loadingId"
          @click="emit('pick', p)"
        />
      </div>
      <p v-if="siteLoading" class="text-muted-foreground flex items-center gap-2 text-xs">
        <Loader2 class="size-4 shrink-0" />{{ $t("Загружаем памятники с сайта…") }}
      </p>
      <div v-else-if="siteFailed" class="text-muted-foreground text-xs" role="alert">
        {{ $t("Сайт не отвечает. Памятник можно выбрать или добавить в «Загруженные».") }}
        <button type="button" class="text-foreground underline" @click="retry">{{ $t("Повторить") }}</button>
      </div>
      <p v-else-if="!siteProducts.length" class="text-muted-foreground text-xs">
        {{
          search.trim()
            ? $t("В «{0}» ничего не нашлось по «{1}».", [VARIANT_CATEGORIES[category], search.trim()])
            : $t("В категории «{0}» на сайте пока нет памятников.", [VARIANT_CATEGORIES[category]])
        }}
      </p>
    </template>
  </div>
</template>
