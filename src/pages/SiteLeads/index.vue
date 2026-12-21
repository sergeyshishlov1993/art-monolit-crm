<template>
  <div class="page">
    <div class="page-header">
      <div class="search-group flex w-full flex-wrap items-center gap-3 sm:w-auto">
        <SearchInput
          v-model="search"
          :placeholder="$t('Имя или телефон')"
          @update:model-value="onSearch()"
        />
        <Select v-model="status" @update:model-value="load(1)">
          <SelectTrigger class="min-w-40" :aria-label="$t('Статус')"
            ><SelectValue
          /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{{ $t("Все статусы") }}</SelectItem>
            <SelectItem
              v-for="(label, key) in STATUS_LABELS"
              :key="key"
              :value="key"
              >{{ label }}</SelectItem
            >
          </SelectContent>
        </Select>
        <span
          class="bg-secondary text-muted-foreground rounded-full px-3 py-1 text-sm"
        >
          {{ $t("Всего:") }}
          <span class="text-foreground font-semibold tabular-nums">{{
            pagination.rowsNumber
          }}</span>
        </span>
      </div>
    </div>

    <app-table
      v-model:pagination="pagination"
      :rows="rows"
      :columns="columns"
      :loading="loading"
      :no-data-label="$t('Заявок нет')"
      :filtered="!!search || status !== 'ALL'"
      @reset="onReset"
      @request="
        ({ pagination: p }: { pagination: TablePagination }) => load(p.page)
      "
    >
      <template #body-cell-name="{ row }">
        <div class="flex flex-col">
          <span>{{ row.name }}</span>
          <a :href="`tel:${row.phone}`" class="text-muted-foreground text-xs">{{
            row.phone
          }}</a>
        </div>
      </template>
      <template #body-cell-request="{ row }">
        <div class="flex max-w-80 items-center gap-2">
          <SiteThumb
            :image-url="row.productImageUrl"
            :title="row.productTitle"
          />
          <div class="flex min-w-0 flex-col">
            <span v-if="row.productTitle" class="font-medium">{{
              row.productTitle
            }}</span>
            <span
              v-if="row.message"
              class="text-muted-foreground line-clamp-2 text-xs"
              :title="row.message"
              >{{ row.message }}</span
            >
          </div>
        </div>
      </template>
      <template #body-cell-status="{ row }">
        <Select
          :model-value="row.status"
          :disabled="saving === row.id"
          @update:model-value="(v) => save(row, { status: String(v) })"
        >
          <SelectTrigger
            class="lead-status min-w-36"
            :style="{ '--pill': STATUS_COLORS[row.status] }"
            :aria-label="$t('Статус заявки')"
            ><SelectValue
          /></SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="(label, key) in STATUS_LABELS"
              :key="key"
              :value="key"
              >{{ label }}</SelectItem
            >
          </SelectContent>
        </Select>
        <!-- Причина отказа необязательна -->
        <Input
          v-if="row.status === 'REJECTED'"
          :model-value="row.rejectReason ?? ''"
          :placeholder="$t('Причина отказа')"
          :aria-label="$t('Причина отказа')"
          class="mt-1 min-w-36"
          @change="
            (e: Event) =>
              save(row, { rejectReason: (e.target as HTMLInputElement).value })
          "
        />
      </template>
      <template #body-cell-adminComment="{ row }">
        <Input
          :model-value="row.adminComment ?? ''"
          :placeholder="$t('Комментарий')"
          :aria-label="$t('Комментарий к заявке')"
          class="min-w-40"
          @change="
            (e: Event) =>
              save(row, { adminComment: (e.target as HTMLInputElement).value })
          "
        />
      </template>
      <template #body-cell-actions="{ row }">
        <Button
          v-if="row.preOrderId"
          variant="outline"
          size="sm"
          @click="openPreOrder(row.preOrderId)"
          >{{ $t("Открыть просчёт") }}</Button
        >
        <Button v-else size="sm" @click="createPreOrder(row.id)"
          >{{ $t("Создать просчёт") }}</Button
        >
      </template>
    </app-table>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { useDebounceFn } from "@vueuse/core";
import { toast } from "vue-sonner";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import SearchInput from "@/components/base/SearchInput.vue";
import SiteThumb from "@/components/base/SiteThumb.vue";
import { ApiUrl } from "@/services/api";
import type { TablePagination } from "@/components/base/AppTable.vue";
import type { TableColumn } from "@/types/table";
import { dateLocale, tr } from "@/i18n";

// Заявки с сайта: хранятся на сайте, здесь — список, статус и комментарий (меняются и в админке сайта).
type SiteLeadRow = {
  id: string;
  number: number;
  createdAt: string;
  name: string;
  phone: string;
  message: string | null;
  status: string;
  rejectReason: string | null;
  adminComment: string | null;
  city: string | null;
  utmSource: string | null;
  utmCampaign: string | null;
  productTitle: string | null;
  productImageUrl: string | null;
  preOrderId: string | null;
};

const STATUS_LABELS: Record<string, string> = {
  NEW: tr("Новая"),
  IN_PROGRESS: tr("В работе"),
  CALCULATION: tr("Просчёт"),
  OFFER: tr("Предложение"),
  ORDERED: tr("Заказ"),
  REJECTED: tr("Отказ"),
};
// Цвета — как у статусов заказов и просчётов (переменная --pill, см. .status-badge).
const STATUS_COLORS: Record<string, string> = {
  NEW: "#3b82f6",
  IN_PROGRESS: "var(--warning)",
  CALCULATION: "#8b5cf6",
  OFFER: "#06b6d4",
  ORDERED: "var(--success)",
  REJECTED: "var(--destructive)",
};
const CITY_LABELS: Record<string, string> = {
  cherkasy: tr("Черкаси"),
  zaporizhzhia: "Запоріжжя",
};

const router = useRouter();
const rows = ref<SiteLeadRow[]>([]);
const loading = ref(true);
const saving = ref<string | null>(null);
const search = ref("");
const status = ref("ALL");
const pagination = ref<TablePagination>({
  page: 1,
  rowsPerPage: 20,
  rowsNumber: 0,
});

const columns: TableColumn[] = [
  { name: "number", label: "№", field: "number", align: "left" },
  {
    name: "createdAt",
    label: tr("Когда"),
    field: "createdAt",
    format: (v: string) =>
      new Date(v).toLocaleString(dateLocale, {
        dateStyle: "short",
        timeStyle: "short",
      }),
    align: "left",
  },
  { name: "name", label: tr("Клиент"), field: "name", align: "left" },
  { name: "request", label: tr("Запрос"), field: "message", align: "left" },
  {
    name: "city",
    label: tr("Город"),
    field: "city",
    format: (v: string | null) => (v ? (CITY_LABELS[v] ?? v) : "—"),
    align: "left",
  },
  {
    name: "source",
    label: tr("Реклама"),
    field: (row) =>
      [row.utmSource, row.utmCampaign].filter(Boolean).join(" / ") || "—",
    align: "left",
  },
  { name: "status", label: tr("Статус"), field: "status", align: "left" },
  {
    name: "adminComment",
    label: tr("Комментарий"),
    field: "adminComment",
    align: "left",
  },
  { name: "actions", label: tr("Просчёт"), field: "id", align: "right" },
];

async function load(page = pagination.value.page ?? 1) {
  loading.value = true;
  try {
    const { data } = await axios.get<{
      items: SiteLeadRow[];
      total: number;
      page: number;
    }>(`${ApiUrl}/site-leads`, {
      params: {
        page,
        ...(status.value !== "ALL" && { status: status.value }),
        ...(search.value.trim() && { search: search.value.trim() }),
      },
    });
    rows.value = data.items;
    pagination.value = {
      ...pagination.value,
      page: data.page,
      rowsNumber: data.total,
    };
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

async function save(
  row: SiteLeadRow,
  patch: { status?: string; rejectReason?: string; adminComment?: string },
) {
  saving.value = row.id;
  try {
    const { data } = await axios.put<{
      status: string;
      rejectReason: string | null;
      adminComment: string | null;
    }>(`${ApiUrl}/site-leads/${row.id}`, patch);
    Object.assign(row, data);
  } catch (error) {
    console.error("Ошибка сохранения заявки:", error);
    toast.error(tr("Не удалось сохранить заявку"));
  } finally {
    saving.value = null;
  }
}

const createPreOrder = (siteLeadId: string) =>
  router.push({ name: "calculate-create", query: { siteLeadId } });
const openPreOrder = (id: string) =>
  router.push({ name: "calculate-create", query: { id, isCreated: "false" } });

onMounted(() => load(1));
</script>

<style scoped>
/* Статус заявки подсвечен цветом, как бейдж статуса */
.lead-status {
  background: color-mix(in srgb, var(--pill) 16%, transparent);
  border-color: color-mix(in srgb, var(--pill) 35%, transparent);
  color: color-mix(in srgb, var(--pill) 80%, var(--foreground));
  font-weight: 600;
}
</style>
