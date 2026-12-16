<template>
  <div class="page">
    <!-- Панель как у заказов: поиск и число просчётов слева, новый просчёт справа -->
    <div class="page-header">
      <div class="flex w-full flex-wrap items-center gap-3 sm:w-auto">
        <SearchInput v-model="searchQuery" :placeholder="$t('Поиск по просчетам')" @update:model-value="handlerSearch()" />
        <span class="bg-secondary text-muted-foreground rounded-full px-3 py-1 text-sm">
          {{ $t("Всего:") }} <span class="text-foreground font-semibold tabular-nums">{{ store.pagination.rowsNumber }}</span>
        </span>
      </div>
      <Button @click="addItem"><Plus />{{ $t("Новый просчет") }}</Button>
    </div>

    <!-- колонка панели плавно раскрывается/сворачивается вместе с панелью -->
    <div
      class="grid gap-y-6 transition-[grid-template-columns,column-gap] duration-300 ease-out"
      :class="
        !inlinePanel
          ? 'grid-cols-1'
          : selected
            ? 'grid-cols-[minmax(0,1fr)_400px] gap-x-6'
            : 'grid-cols-[minmax(0,1fr)_0px] gap-x-0'
      "
    >
      <div class="flex min-w-0 flex-col gap-4">
        <!-- Фильтры как у заказов: статусы полосой, магазин и период — в панели под кнопкой -->
        <div class="flex items-center gap-2">
          <StatusTabs
            class="flex-1"
            :options="statusOptions"
            :model-value="typeof selectedStatus === 'string' ? null : selectedStatus.value"
            @update:model-value="onStatusFilter"
          />

          <FilterPopover v-model:open="filtersOpen" :count="filterCount" @reset="onReset">
            <div v-if="isAllStores" class="field">
              <span>{{ $t("Магазин") }}</span>
              <DropdownMenu>
                <DropdownMenuTrigger as-child>
                  <Button variant="secondary" class="field__control">
                    {{ $td(storeOwner.storeOptions.find((s) => s.id === selectedStores)?.name) || $t("Все") }}<ChevronDown class="ml-auto" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" class="w-(--reka-dropdown-menu-trigger-width)">
                  <!-- «Все магазины» — id null; в радио-группе значение должно быть строкой -->
                  <DropdownMenuRadioGroup :model-value="selectedStores ?? ''" @update:model-value="onStoreFilter">
                    <DropdownMenuRadioItem v-for="opt in storeOwner.storeOptions" :key="opt.id ?? ''" :value="opt.id ?? ''">
                      {{ $td(opt.name) }}
                    </DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div class="field">
              <span>
                {{ $t("Период") }}<template v-if="formattedDateRange">: <b class="text-foreground font-medium">{{ formattedDateRange }}</b></template>
              </span>
              <RangeCalendar v-model="period" class="-mx-1 p-0" locale="ru" :week-starts-on="1" @update:model-value="onPeriod" />
            </div>
          </FilterPopover>
        </div>

        <BulkBar :count="checkedRows.length" :busy="bulkBusy" @clear="checked = []">
          <Button variant="outline" size="sm" :disabled="bulkBusy" @click="bulkReject"><CloseCircle />{{ $t("Отказ") }}</Button>
          <Button variant="ghost" size="sm" class="text-destructive hover:text-destructive" :disabled="bulkBusy" @click="bulkRemove"><Trash2 />{{ $t("Удалить") }}</Button>
        </BulkBar>

        <ListTable
          v-model:checked="checked"
          :columns="columns"
          :rows="store.rows"
          :row-key="(row) => row.id"
          :selected="selected"
          :loading="pending > 0"
          :empty-text="searchQuery || hasFilters ? $t('Ничего не найдено. Измените поиск или фильтры.') : $t('Просчётов нет')"
          :pagination="store.pagination"
          @select="(row) => (selected = selected && selected.id === row.id ? null : row)"
          @page="(p, perPage) => onRequest({ pagination: { page: p, rowsPerPage: perPage } })"
        >
          <template #cell="{ row, col }">
            <template v-if="col.name === 'number'">
              <div class="font-semibold">№{{ row.number }}</div>
              <div class="text-muted-foreground text-[13px]">{{ new Date(row.createdAt).toLocaleDateString(dateLocale) }}</div>
            </template>

            <div v-else-if="col.name === 'client'" class="flex items-center gap-3">
              <span :class="avatarClass" :style="avatarStyle(clientName(row))">{{ initial(clientName(row)) }}</span>
              <div class="min-w-0">
                <div class="truncate font-medium">{{ clientName(row) || "—" }}</div>
                <div class="text-muted-foreground text-[13px]">{{ row.phone }}</div>
              </div>
            </div>

            <div v-else-if="col.name === 'status'" class="flex flex-col items-start gap-1">
              <span class="status-badge" :class="statusOf(row).class" :title="row.rejectComment ?? undefined">
                {{ statusOf(row).label }}
              </span>
              <span
                v-if="row.isDraft && row.callbackAt"
                class="text-xs"
                :class="isDue(row) ? 'text-destructive font-medium' : 'text-muted-foreground'"
                :title="$t('Перезвонить {0}', [callbackLabel(row)])"
              >
                {{ $t("Перезвонить") }} {{ callbackLabel(row) }} · {{ countdown(row.callbackAt, now.getTime()) }}
              </span>
            </div>

            <div v-else-if="col.name === 'action'" class="inline-flex" @click.stop @keydown.enter.stop>
              <DropdownMenu>
                <DropdownMenuTrigger as-child>
                  <Button variant="ghost" size="icon-sm" :aria-label="$t('Действия с просчётом')"><Ellipsis /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem @select="openOrder(row)"><ExternalLink />{{ $t("Открыть просчёт") }}</DropdownMenuItem>
                  <DropdownMenuItem :disabled="!row.isDraft" @select="moveItem(row)">
                    <ArrowLeftRight />{{ row.isDraft ? $t("Внести в заказы") : $t("В заказах") }}
                  </DropdownMenuItem>
                  <DropdownMenuItem :disabled="!row.isDraft" @select="calling = row"><PhoneCalling />{{ $t("Перезвонить") }}</DropdownMenuItem>
                  <DropdownMenuItem :disabled="!row.isDraft" @select="rejecting = [row]"><CloseCircle />{{ row.rejectedAt ? $t("Изменить отказ") : $t("Отказ") }}</DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" @select="onRemove(row)"><Trash2 />{{ $t("Удалить") }}</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <template v-else-if="col.name === 'totalPrice'">{{ formatUAH(row.totalPrice) }}</template>
            <div v-else-if="col.name === 'name'" class="flex items-center gap-2">
              <SiteThumb :image-url="row.siteLeadAttribution?.product?.imageUrl" :title="row.siteLeadAttribution?.product?.name" :url="siteLinkIn(row.comment)" />
              {{ row.name || "—" }}
            </div>
            <template v-else-if="col.name === 'source'">{{ $td(row.source) || "—" }}</template>
            <template v-else-if="col.name === 'storeAddress'">{{ row.storeAddress || "—" }}</template>
          </template>
        </ListTable>
      </div>

      <!-- Широкий экран: панель просчёта рядом с таблицей; пока список не пришёл — заглушка -->
      <!-- Открытие, закрытие и смена строки — панель плавно выезжает/уезжает вправо (key: новая строка — новая панель) -->
      <transition name="panel" mode="out-in">
        <PreOrderDetails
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
        <SheetTitle class="sr-only">{{ $t("Просчёт") }}</SheetTitle>
        <PreOrderDetails v-if="selected" v-bind="detailsProps" class="h-full rounded-none border-0" />
      </SheetContent>
    </Sheet>

    <!-- Окна после панели: на узком экране они открываются поверх неё -->
    <RejectDialog :rows="rejecting" @close="rejecting = []" @saved="onRejected" />
    <MoveDialog :row="moving" @close="moving = null" @move="moveItem" />
    <CallbackDialog :row="calling" @close="calling = null" @saved="(at) => calling && (calling.callbackAt = at)" />
  </div>
</template>

<script setup lang="ts">
import SiteThumb, { siteLinkIn } from "@/components/base/SiteThumb.vue";
import { computed, ref, shallowRef, watch } from "vue";
import type { DateRange } from "reka-ui";
import { useIntervalFn, useMediaQuery, useNow } from "@vueuse/core";
import { toast } from "vue-sonner";
import { countdown } from "@/utils/countdown";
import { ArrowLeftRight, ChevronDown, CloseCircle, Ellipsis, ExternalLink, PhoneCalling, Plus, Trash2 } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { RangeCalendar } from "@/components/ui/range-calendar";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import SearchInput from "@/components/base/SearchInput.vue";
import BulkBar from "@/components/base/BulkBar.vue";
import type { PreOrder, PreOrderWithRelations } from "@/types/api";
import { usePreOrders } from "@/stores/PreOrders";
import { useUserStore } from "@/stores/User";
import { useOwner } from "@/stores/Owner";
import { pending } from "@/services/loading";
import { useCheckedRows } from "@/composables/useCheckedRows";
import { runBulk } from "@/utils/bulk";
import { formatUAH } from "@/utils/money";
import StatusTabs from "@/pages/TableOrders/components/StatusTabs.vue";
import FilterPopover from "@/pages/TableOrders/components/FilterPopover.vue";
import ListTable from "@/pages/TableOrders/components/ListTable.vue";
import type { ListColumn } from "@/pages/TableOrders/components/ListTable.vue";
import { confirmDelete } from "@/services/confirm";
import { avatarStyle, initial } from "@/pages/TableOrders/avatar";
import PreOrderDetails from "./components/PreOrderDetails.vue";
import RejectDialog from "./components/RejectDialog.vue";
import CallbackDialog from "./components/CallbackDialog.vue";
import MoveDialog from "./components/MoveDialog.vue";

import { usePreOrderFilters } from "./composables/usePreOrderFilters";
import { usePreOrderActions } from "./composables/usePreOrderActions";
import { usePreOrderPagination } from "./composables/usePreOrderPagination";
import { usePreOrderStoreInit } from "./composables/usePreOrderStoreInit";
import { dateLocale, tr, trData } from "@/i18n";

const {
  formattedDateRange,
  selectedDateRange,
  selectedStores,
  statusOptions,
  selectedStatus,
  searchQuery,
  updateFormattedDateRange,
  handleStoreChange,
  filterStatus,
  clearStatus,
  handlerSearch,
  resetFilters,
} = usePreOrderFilters();

const { addItem, openOrder, moveItem, moving, removeItem } = usePreOrderActions();

const { onRequest } = usePreOrderPagination();

usePreOrderStoreInit();

const store = usePreOrders();
const storeOwner = useOwner();
const storeUser = useUserStore();
const isAllStores = computed(() => storeUser.user?.address === "Все магазины");
const filtersOpen = ref(false);

// Фильтры в панели (без статуса): их число — на кнопке
const filterCount = computed(() => [selectedStores.value != null, formattedDateRange.value].filter(Boolean).length);
const hasFilters = computed(() => typeof selectedStatus.value !== "string" || filterCount.value > 0);

// null — «Все»
const onStatusFilter = (value: string | null) => {
  if (value === null) return clearStatus();
  const option = statusOptions.value.find((o) => o.value === value);
  if (option) filterStatus(option);
};
const onStoreFilter = (value: unknown) => {
  selectedStores.value = value ? String(value) : null;
  handleStoreChange(selectedStores.value);
};

// Период: календарь отдаёт даты, фильтр ждёт строки YYYY-MM-DD
const period = shallowRef<DateRange>({ start: undefined, end: undefined });
const onPeriod = (range: DateRange) => {
  if (!range.start || !range.end) return;
  selectedDateRange.value = { from: range.start.toString(), to: range.end.toString() };
  updateFormattedDateRange(selectedDateRange.value);
  filtersOpen.value = false;
};
const onReset = () => {
  period.value = { start: undefined, end: undefined };
  selectedStores.value = null;
  filtersOpen.value = false;
  resetFilters();
};

// Просчёт в панели справа: открывается по клику на строку, по умолчанию закрыта (как у заказов).
const selected = ref<PreOrderWithRelations | null>(null);
const inlinePanel = useMediaQuery("(min-width: 1280px)");
// Список перезапросили (фильтр, страница, удаление): в панели — та же строка из нового списка, нет её — панель закрывается.
watch(
  () => store.rows,
  (list) => {
    if (selected.value) selected.value = list.find((r) => r.id === selected.value?.id) ?? null;
  }
);

const onRemove = (row: PreOrderWithRelations) =>
  confirmDelete(tr("Удалить просчёт «{0}»?", [row.name || tr("без названия")]), () => {
    if (selected.value?.id === row.id) selected.value = null;
    removeItem(row.id);
  });
const detailsProps = computed(() => {
  const row = selected.value as PreOrderWithRelations;
  return {
    row,
    onClose: () => (selected.value = null),
    onOpen: () => openOrder(row),
    onMove: () => moveItem(row),
    onRemove: () => onRemove(row),
    onReject: () => (rejecting.value = [row]),
    onCallback: () => (calling.value = row),
  };
});

// «Отказ» (клиент не купил) — у просчёта, который не стал заказом.
const rejecting = ref<PreOrderWithRelations[]>([]);
const onRejected = (row: PreOrder, fields: Partial<PreOrder>) => {
  Object.assign(row, fields);
  checked.value = checked.value.filter((id) => id !== row.id);
};

// Действия над отмеченными просчётами; отмеченными остаются те, с которыми не получилось
const checked = useCheckedRows("calculations");
const checkedRows = computed(() => store.rows.filter((r) => checked.value.includes(r.id)));
watch(
  () => store.rows,
  (list) => (checked.value = checked.value.filter((id) => list.some((r) => r.id === id)))
);
const bulkBusy = ref(false);
const bulkReject = () => {
  const list = checkedRows.value.filter((r) => r.isDraft);
  const skipped = checkedRows.value.length - list.length;
  if (skipped) toast.info(tr("Пропущены, уже стали заказами: {0}", [skipped]));
  rejecting.value = list;
};
const bulkRemove = () => {
  const list = checkedRows.value;
  confirmDelete(tr("Удалить отмеченные просчёты: {0}?", [list.length]), async () => {
    bulkBusy.value = true;
    try {
      checked.value = (await runBulk(list, (r) => store.removePreOrder(r.id))).map((r) => r.id);
      await store.reloadPage();
    } finally {
      bulkBusy.value = false;
    }
  });
};
// «Перезвонить»: дата напоминания; просроченное — красным.
const calling = ref<PreOrderWithRelations | null>(null);
const now = useNow({ scheduler: (cb) => useIntervalFn(cb, 30_000) }); // обратный отсчёт обновляется сам
const isDue = (row: PreOrderWithRelations) => !!row.callbackAt && new Date(row.callbackAt) <= now.value;
const callbackLabel = (row: PreOrderWithRelations) =>
  new Date(row.callbackAt!).toLocaleString(dateLocale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const statusOf = (row: PreOrderWithRelations) =>
  !row.isDraft
    ? { label: tr("Заказан"), class: "is-ordered" }
    : row.rejectedAt
      ? { label: tr("Отказ: {0}", [trData(row.rejectReason)]), class: "is-rejected" }
      : { label: tr("На этапе просчёта"), class: "is-draft" };

const clientName = (row: PreOrderWithRelations) => `${row.first_name ?? ""} ${row.second_name ?? ""}`.trim();
const avatarClass = "grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold text-white";

// Колонки как у заказов. При открытой панели — короткий набор: остальное видно в панели.
const compactColumns = ["number", "client", "totalPrice", "status", "action"];
const columns = computed<ListColumn[]>(() => {
  const all: ListColumn[] = [
    { name: "number", label: tr("Номер"), skeleton: "order" },
    { name: "client", label: tr("Клиент"), skeleton: "client" },
    { name: "name", label: tr("Название") },
    { name: "totalPrice", label: tr("Сумма"), class: "text-right tabular-nums font-semibold", skeleton: "amount" },
    { name: "status", label: tr("Статус"), skeleton: "badge" },
    { name: "source", label: tr("Источник") },
    { name: "storeAddress", label: tr("Магазин") },
    { name: "action", label: "", class: "w-12 text-right", skeleton: "action" },
  ];
  return inlinePanel.value && selected.value ? all.filter((col) => compactColumns.includes(col.name)) : all;
});
</script>

<style scoped>
.is-draft {
  --pill: var(--warning);
}
.is-ordered {
  --pill: var(--success);
}
.is-rejected {
  --pill: var(--destructive);
}

.field {
  display: grid;
  gap: 6px;
  font-size: 13px;
  color: var(--muted-foreground);
}
.field__control {
  height: 40px;
  justify-content: flex-start;
  border-radius: 10px;
  color: var(--foreground);
  font-size: 14px;
  font-weight: 400;
}
</style>
