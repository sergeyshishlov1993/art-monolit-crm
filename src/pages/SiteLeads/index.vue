<template>
  <div class="page">
    <div class="page-header">
      <div class="search-group flex w-full flex-wrap items-center gap-3 sm:w-auto">
        <SearchInput v-model="search" :placeholder="$t('Имя или телефон')" @update:model-value="onSearch()" />
        <Select v-model="status" @update:model-value="load(1)">
          <SelectTrigger class="min-w-40" :aria-label="$t('Статус')"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{{ $t("Все статусы") }}</SelectItem>
            <SelectItem v-for="(label, key) in STATUS_LABELS" :key="key" :value="key">{{ label }}</SelectItem>
          </SelectContent>
        </Select>
        <span class="bg-secondary text-muted-foreground rounded-full px-3 py-1 text-sm">
          {{ $t("Всего:") }}
          <span class="text-foreground font-semibold tabular-nums">{{ pagination.rowsNumber }}</span>
        </span>
      </div>
    </div>

    <!-- Как у просчётов: на широком экране панель заявки рядом с таблицей, колонка плавно раскрывается -->
    <div
      class="-mx-1 grid gap-y-6 overflow-x-clip px-1 transition-[grid-template-columns,column-gap] duration-300 ease-out"
      :class="!inlinePanel ? 'grid-cols-1' : selected ? 'grid-cols-[minmax(0,1fr)_400px] gap-x-6' : 'grid-cols-[minmax(0,1fr)_0px] gap-x-0'"
    >
      <ListTable
        :columns="columns"
        :rows="rows"
        :row-key="(row) => row.id"
        :selected="selected"
        :loading="loading"
        :filtered="!!search || status !== 'ALL'"
        :empty-text="$t('Заявок нет')"
        :pagination="pagination"
        @reset="onReset"
        @select="(row) => (selected = selected?.id === row.id ? null : row)"
        @page="(p, perPage) => load(p, perPage)"
      >
        <template #cell="{ row, col }">
          <template v-if="col.name === 'number'">
            <div class="font-semibold">№{{ row.number }}</div>
            <div class="text-muted-foreground text-[length:var(--text-13)]">
              {{ new Date(row.createdAt).toLocaleString(dateLocale, { dateStyle: "short", timeStyle: "short" }) }}
            </div>
          </template>
          <div v-else-if="col.name === 'client'" class="min-w-0">
            <div class="truncate font-medium">{{ row.name || "—" }}</div>
            <div class="text-muted-foreground text-[length:var(--text-13)]">{{ row.phone }}</div>
          </div>
          <div v-else-if="col.name === 'request'" class="flex max-w-80 items-center gap-2">
            <SiteThumb :image-url="row.productImageUrl" :title="row.productTitle" />
            <div class="flex min-w-0 flex-col">
              <span v-if="row.productTitle" class="font-medium">{{ row.productTitle }}</span>
              <span v-if="row.message" class="text-muted-foreground line-clamp-2 text-xs">{{ row.message }}</span>
            </div>
          </div>
          <template v-else-if="col.name === 'city'">{{ row.city ? (CITY_LABELS[row.city] ?? row.city) : "—" }}</template>
          <template v-else-if="col.name === 'source'">{{ [row.utmSource, row.utmCampaign].filter(Boolean).join(" / ") || "—" }}</template>
          <span
            v-else-if="col.name === 'status'"
            class="status-badge"
            :style="{ '--pill': STATUS_COLORS[row.status] }"
            :title="row.status === 'REJECTED' ? (row.rejectReason ?? undefined) : undefined"
            >{{ STATUS_LABELS[row.status] ?? row.status }}</span
          >
        </template>
      </ListTable>

      <transition name="panel" mode="out-in">
        <SiteLeadDetails
          v-if="inlinePanel && selected"
          :key="selected.id"
          v-bind="detailsProps"
          class="sticky top-6 max-h-[calc(100vh-160px)] min-h-[440px] w-[400px]"
          @keydown.esc="selected = null"
        />
      </transition>
    </div>

    <!-- Узкий экран: панель поверх, справа -->
    <Sheet :open="!inlinePanel && !!selected" @update:open="(open) => !open && (selected = null)">
      <SheetContent side="right" class="w-full gap-0 border-0 p-0 sm:max-w-[440px] [&>button:last-child]:hidden">
        <SheetTitle class="sr-only">{{ $t("Заявка") }}</SheetTitle>
        <SiteLeadDetails v-if="selected" v-bind="detailsProps" class="h-full rounded-none border-0" />
      </SheetContent>
    </Sheet>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { useDebounceFn, useMediaQuery } from "@vueuse/core";
import { toast } from "vue-sonner";
import axios from "axios";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import SearchInput from "@/components/base/SearchInput.vue";
import SiteThumb from "@/components/base/SiteThumb.vue";
import ListTable, { type ListColumn } from "@/pages/TableOrders/components/ListTable.vue";
import SiteLeadDetails from "./components/SiteLeadDetails.vue";
import { CITY_LABELS, STATUS_COLORS, STATUS_LABELS, type SiteLeadPatch, type SiteLeadRow } from "./leads";
import { ApiUrl } from "@/services/api";
import { dateLocale, tr } from "@/i18n";

const router = useRouter();
const rows = ref<SiteLeadRow[]>([]);
const loading = ref(true);
const saving = ref<string | null>(null);
const search = ref("");
const status = ref("ALL");
const pagination = ref({ page: 1, rowsPerPage: 20, rowsNumber: 0 });
const selected = ref<SiteLeadRow | null>(null);
const inlinePanel = useMediaQuery("(min-width: 1280px)");

// Открыта панель — в таблице только главное
const compactColumns = ["number", "client", "status"];
const columns = computed<ListColumn[]>(() => {
  const all: ListColumn[] = [
    { name: "number", label: "№", skeleton: "order" },
    { name: "client", label: tr("Клиент"), skeleton: "client" },
    { name: "request", label: tr("Запрос") },
    { name: "city", label: tr("Город") },
    { name: "source", label: tr("Реклама") },
    { name: "status", label: tr("Статус"), skeleton: "badge" },
  ];
  return inlinePanel.value && selected.value ? all.filter((col) => compactColumns.includes(col.name)) : all;
});

async function load(page = pagination.value.page, perPage = pagination.value.rowsPerPage) {
  loading.value = true;
  try {
    const { data } = await axios.get<{ items: SiteLeadRow[]; total: number; page: number }>(`${ApiUrl}/site-leads`, {
      params: {
        page,
        limit: perPage,
        ...(status.value !== "ALL" && { status: status.value }),
        ...(search.value.trim() && { search: search.value.trim() }),
      },
    });
    rows.value = data.items;
    pagination.value = { page: data.page, rowsPerPage: perPage, rowsNumber: data.total };
    // открытая заявка остаётся открытой, если она есть на новой странице
    if (selected.value) selected.value = data.items.find((r) => r.id === selected.value?.id) ?? null;
  } catch (error) {
    console.error("Ошибка загрузки заявок с сайта:", error);
    toast.error(tr("Не удалось загрузить заявки с сайта"));
  } finally {
    loading.value = false;
  }
}
const onSearch = useDebounceFn(() => load(1), 350);
const onReset = () => {
  search.value = "";
  status.value = "ALL";
  load(1);
};

async function save(row: SiteLeadRow, patch: SiteLeadPatch) {
  saving.value = row.id;
  try {
    const { data } = await axios.put<Pick<SiteLeadRow, "status" | "rejectReason" | "adminComment">>(`${ApiUrl}/site-leads/${row.id}`, patch);
    Object.assign(row, data);
  } catch (error) {
    console.error("Ошибка сохранения заявки:", error);
    toast.error(tr("Не удалось сохранить заявку"));
  } finally {
    saving.value = null;
  }
}

const detailsProps = computed(() => {
  const row = selected.value as SiteLeadRow;
  return {
    row,
    saving: saving.value === row.id,
    onClose: () => (selected.value = null),
    onSave: (patch: SiteLeadPatch) => save(row, patch),
    onCreatePreOrder: () => router.push({ name: "calculate-create", query: { siteLeadId: row.id } }),
    onOpenPreOrder: () => router.push({ name: "calculate-create", query: { id: row.preOrderId!, isCreated: "false" } }),
  };
});

onMounted(() => load(1));
</script>
