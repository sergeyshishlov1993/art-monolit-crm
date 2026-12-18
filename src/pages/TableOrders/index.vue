<template>
  <div class="page">
    <!-- Панель: поиск и число заказов слева, новый заказ справа (заголовок и аккаунт — в общей шапке) -->
    <div class="page-header">
      <div class="search-group flex w-full flex-wrap items-center gap-3 sm:w-auto">
        <SearchInput v-model="searchQuery" :placeholder="$t('Поиск по заказам')" @update:model-value="handlerSearch()" />
        <span class="bg-secondary text-muted-foreground rounded-full px-3 py-1 text-sm">
          {{ $t("Всего:") }} <span class="text-foreground font-semibold tabular-nums">{{ store.pagination.rowsNumber }}</span>
        </span>
      </div>
      <div class="btn-row flex flex-wrap gap-2">
        <!-- На телефоне рядом с «Новый заказ» только иконка, иначе ряд со счётчиком не помещается -->
        <Button :variant="showArchive ? 'secondary' : 'outline'" :aria-pressed="showArchive" :title="$t('Архив заказов')" @click="toggleArchive"><Package /><span :class="canWrite && !showArchive && 'max-sm:sr-only'">{{ $t("Архив заказов") }}</span></Button>
        <Button v-if="canWrite && !showArchive" @click="addItem"><Plus />{{ $t("Новый заказ") }}</Button>
      </div>
    </div>

    <!-- колонка панели плавно раскрывается/сворачивается вместе с панелью; лишнее обрезается, иначе страница на миг шире экрана -->
    <div
      class="-mx-1 grid gap-y-6 overflow-x-clip px-1 transition-[grid-template-columns,column-gap] duration-300 ease-out"
      :class="
        !inlinePanel
          ? 'grid-cols-1'
          : selected
            ? 'grid-cols-[minmax(0,1fr)_400px] gap-x-6'
            : 'grid-cols-[minmax(0,1fr)_0px] gap-x-0'
      "
    >
      <div class="flex min-w-0 flex-col gap-4">
        <!-- Фильтры как в референсе: статусы полосой, остальное — в панели под кнопкой -->
        <div class="flex items-center gap-2">
          <StatusTabs
            class="flex-1"
            dots
            :options="statusOptions"
            :model-value="selectedStatus"
            @update:model-value="selectStatus"
          />

          <FilterPopover v-model:open="filtersOpen" :count="filterCount" @reset="onReset">
            <div class="field">
              <span>{{ $t("Источник") }}</span>
              <DropdownMenu>
                <DropdownMenuTrigger as-child>
                  <Button variant="secondary" class="field__control">{{ $td(selectedSource) || $t("Все") }}<ChevronDown class="ml-auto" /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" class="w-(--reka-dropdown-menu-trigger-width)">
                  <DropdownMenuRadioGroup :model-value="selectedSource" @update:model-value="(v) => selectSource(String(v))">
                    <DropdownMenuRadioItem v-for="opt in source" :key="opt" :value="opt">{{ $td(opt) }}</DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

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
                  <DropdownMenuRadioGroup :model-value="selectedStores ?? ''" @update:model-value="handleStoreChange">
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
              <RangeCalendar v-model="period" class="-mx-1 p-0" :locale="dateLocale" :week-starts-on="1" @update:model-value="onPeriod" />
            </div>
          </FilterPopover>

          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger as-child>
                <DropdownMenuTrigger as-child>
                  <Button variant="outline" size="icon-lg" class="shrink-0 rounded-xl" :aria-label="$t('Ещё')"><Ellipsis /></Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>{{ $t("Ещё") }}</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end">
              <DropdownMenuItem @select="showFilters = true"><SlidersHorizontal />{{ $t("Все фильтры") }}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <ListTable
          v-model:checked="checked"
          :checkable="(row) => !row.isDraft"
          :columns="columns"
          :rows="rows"
          :row-key="(row) => row.id ?? 'draft'"
          :selected="selected"
          :loading="pending > 0"
          :filtered="!!searchQuery || hasFilters"
          :empty-text="showArchive ? $t('Архив заказов пуст') : $t('Заказов пока нет')"
          :pagination="store.pagination"
          @reset="onReset"
          @select="(row) => (selected = selected && selected.id === row.id ? null : row)"
          @page="(p, perPage) => onRequest({ pagination: { page: p, rowsPerPage: perPage } })"
        >
          <template #cell="{ row, col }">
            <template v-if="col.name === 'order_number'">
              <div class="flex items-center gap-1.5 font-semibold">
                <FilePen v-if="row.isDraft" class="text-warning size-4" :aria-label="$t('Черновик')" />#{{ row.order_number || "—" }}
              </div>
              <div class="text-muted-foreground text-[length:var(--text-13)]">{{ new Date(row.createdAt).toLocaleDateString(dateLocale) }}</div>
              <div v-if="hasShortage(row)" class="text-warning text-[length:var(--text-13)] font-medium">{{ $t("Есть позиции не в наличии") }}</div>
            </template>

            <div v-else-if="col.name === 'client'" class="flex items-center gap-3">
              <span :class="avatarClass" :style="avatarStyle(clientName(row))">{{ initial(clientName(row)) }}</span>
              <div class="min-w-0">
                <div class="truncate font-medium">{{ clientName(row) || "—" }}</div>
                <div class="text-muted-foreground text-[length:var(--text-13)]">{{ row.phone }}</div>
              </div>
            </div>

            <span v-else-if="col.name === 'payment'" class="inline-flex items-center gap-1.5 font-medium" :class="payment(row).color">
              <component :is="payment(row).icon" class="size-4" />{{ payment(row).label }}
            </span>

            <!-- Статус: несколько отметок, показывается последняя -->
            <!-- inline-flex: клик гасится только на значке, пустое место ячейки открывает заказ -->
            <div v-else-if="col.name === 'status'" class="inline-flex" @click.stop @keydown.enter.stop>
              <DropdownMenu v-if="!row.isDraft && !row.archivedAt">
                <!-- Отменённый заказ не меняется (отмена окончательная); «Отменён» закрывает меню — поверх него окно подтверждения -->
                <DropdownMenuTrigger
                  class="status-badge status-trigger"
                  :class="getStatusClass(row.status)"
                  :disabled="row.status === 'cancelled'"
                  :aria-label="$t('Статус заказа')"
                >
                  {{ statusLabel(row.status) }}<ChevronDown class="size-3.5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" class="w-56">
                  <DropdownMenuCheckboxItem
                    v-for="opt in editableStatusOptions"
                    :key="opt.value"
                    :model-value="row.activeStatuses.includes(opt.value)"
                    :disabled="updatingStatuses.has(row.id)"
                    @select="(e: Event) => opt.value !== 'cancelled' && e.preventDefault()"
                    @update:model-value="toggleStatus(row, opt.value)"
                  >
                    <span class="status-dot size-2.5 rounded-full" :class="`status-${opt.value}`" />{{ opt.label }}
                  </DropdownMenuCheckboxItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <span v-else class="status-badge" :class="getStatusClass(row.isDraft ? null : row.status)">{{ row.isDraft ? $t("Черновик") : statusLabel(row.status) }}</span>
            </div>

            <div v-else-if="col.name === 'action'" class="inline-flex" @click.stop @keydown.enter.stop>
              <DropdownMenu v-if="canArchive || row.isDraft">
                <DropdownMenuTrigger as-child>
                  <Button variant="ghost" size="icon-sm" :aria-label="$t('Действия с заказом')"><Ellipsis /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem @select="openOrder(row)"><ExternalLink />{{ $t("Открыть заказ") }}</DropdownMenuItem>
                  <DropdownMenuItem :variant="row.isDraft ? 'destructive' : 'default'" @select="manageOrder(row)">
                    <component :is="row.isDraft ? Trash2 : row.archivedAt ? RefreshCw : Package" />
                    {{ row.isDraft ? $t("Удалить черновик") : row.archivedAt ? $t("Восстановить") : $t("В архив") }}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <template v-else-if="col.name === 'prepayment'">{{ formatUAH(row.prepayment) }}</template>
            <template v-else-if="col.name === 'totalPrice'">{{ formatUAH(row.totalPrice) }}</template>
            <div v-else-if="col.name === 'name'" class="flex items-center gap-2">
              <SiteThumb :url="row.siteUrl" />
              {{ row.name || "—" }}
            </div>
            <OrderDates v-else-if="col.name === 'dates'" :order="row" empty="—" class="text-[length:var(--text-13)] whitespace-nowrap" />
            <template v-else-if="col.name === 'source'">{{ $td(row.source) || "—" }}</template>
            <template v-else-if="col.name === 'storeAddress'">{{ row.storeAddress || "—" }}</template>
          </template>
        </ListTable>

        <BulkBar class="sticky bottom-4 z-20" :count="checked?.length ?? 0" :busy="bulkBusy" @clear="checked = []">
          <DropdownMenu v-if="!showArchive">
            <DropdownMenuTrigger as-child>
              <Button variant="outline" size="sm" :disabled="bulkBusy">{{ $t("Поставить статус") }}<ChevronDown /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" class="w-56">
              <DropdownMenuItem v-for="opt in bulkStatusOptions" :key="opt.value" @select="bulkStatus(opt)">
                <span class="status-dot size-2.5 rounded-full" :class="`status-${opt.value}`" />{{ opt.label }}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button v-if="canArchive" variant="outline" size="sm" :disabled="bulkBusy" @click="bulkArchive">
            <RefreshCw v-if="showArchive" /><Package v-else />{{ showArchive ? $t("Восстановить") : $t("В архив") }}
          </Button>
        </BulkBar>
      </div>

      <!-- Широкий экран: панель заказа рядом с таблицей; пока список не пришёл — заглушка -->
      <!-- Открытие, закрытие и смена строки — панель плавно выезжает/уезжает вправо (key: новая строка — новая панель) -->
      <transition name="panel" mode="out-in">
        <OrderDetails
          v-if="inlinePanel && selected"
          :key="selected.id"
          v-bind="detailsProps"
          class="sticky top-6 max-h-[calc(100vh-160px)] min-h-[480px] w-[400px]"
          @keydown.esc="selected = null"
        />
      </transition>
    </div>

    <!-- Узкий экран: панель заказа поверх, справа -->
    <Sheet v-if="!inlinePanel" :open="!!selected" @update:open="(open) => !open && (selected = null)">
      <SheetContent side="right" class="w-full gap-0 border-0 p-0 sm:max-w-[440px] [&>button:last-child]:hidden">
        <SheetTitle class="sr-only">{{ $t("Заказ") }}</SheetTitle>
        <OrderDetails v-if="selected" v-bind="detailsProps" class="h-full rounded-none border-0" />
      </SheetContent>
    </Sheet>

    <FilterDialog
      v-model:showFilters="showFilters"
      :filters="filters"
      :totalOrders="store.totalOrders"
      :formattedTotalSum="formatUAH(store.totalSum)"
      :storeOptions="storeOwner.storeOptions"
      :sourceOptions="source"
      :statusOptions="statusOptions"
      :isAllStores="isAllStores"
    />
  </div>
</template>

<script setup lang="ts">
import SiteThumb from "@/components/base/SiteThumb.vue";
import { computed, reactive, ref, watch } from "vue";
import type { DateRange } from "reka-ui";
import { useMediaQuery } from "@vueuse/core";
import { useRouter } from "vue-router";
import { toast } from "vue-sonner";
import { Check, ChevronDown, Clock, Ellipsis, ExternalLink, FilePen, Package, Plus, RefreshCw, SlidersHorizontal, Trash2, X } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { RangeCalendar } from "@/components/ui/range-calendar";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import OrderDates from "@/components/Block/Order/OrderDates.vue";
import SearchInput from "@/components/base/SearchInput.vue";
import BulkBar from "@/components/base/BulkBar.vue";
import { useUserStore } from "@/stores/User";
import { usePermissionStore } from "@/stores/PermissionStore";
import { useOrders } from "@/stores/Orders";
import type { OrderListRow } from "@/stores/Orders";
import { useOwner } from "@/stores/Owner";
import type { OrderStatusKey } from "@/types/api";
import { pending } from "@/services/loading";
import { confirmDelete } from "@/services/confirm";
import { useCheckedRows } from "@/composables/useCheckedRows";
import { formatUAH, toNumber } from "@/utils/money";
import { hasShortage } from "@/utils/shortage";
import { useOrdersFilters } from "./composables/useOrdersFilters";
import type { OrderStatusOption } from "./composables/useOrdersFilters";
import { useOrdersActions } from "./composables/useOrdersActions";
import { useOrdersPagination } from "./composables/useOrdersPagination";
import { useOrdersStoreInit } from "./composables/useOrdersStoreInit";
import { useOrdersStatus } from "./composables/useOrdersStatus";

import FilterDialog from "./components/FilterDialog.vue";
import FilterPopover from "./components/FilterPopover.vue";
import StatusTabs from "./components/StatusTabs.vue";
import ListTable from "./components/ListTable.vue";
import type { ListColumn } from "./components/ListTable.vue";
import OrderDetails from "./components/OrderDetails.vue";
import { avatarStyle, initial } from "./avatar";
import { dateLocale, tr } from "@/i18n";

const source = ["Google", "Facebook", "Instagram", "Рекомендация", "Магазин", "Сайт"];
const store = useOrders();
const storeOwner = useOwner();
const storeUser = useUserStore();
const showFilters = ref(false);
const filtersOpen = ref(false);
const permissionStore = usePermissionStore();
const canWrite = permissionStore.hasPermission("can_write_orders");
const canArchive = canWrite && permissionStore.hasPermission("can_delete_orders");
const isAllStores = computed(() => storeUser.user?.address === "Все магазины");
const rows = computed(() => store.rows as OrderListRow[]);

const filters = useOrdersFilters();
const {
  showArchive,
  statusOptions,
  searchQuery,
  handlerSearch,
  selectedStatus,
  selectStatus,
  selectedSource,
  selectSource,
  selectedStores,
  handleStoreChange,
  period,
  formattedDateRange,
  selectPeriod,
  resetFilters,
} = filters;
const router = useRouter();
const toggleArchive = () => router.push(showArchive.value ? "/orders" : "/orders/archive");
// Список и архив — один компонент: при переходе между ними он не пересоздаётся, поэтому сбрасываем фильтры и перезапрашиваем
watch(showArchive, () => {
  checkedKeys.value = [];
  resetFilters();
});

// Фильтры в панели (без статуса): их число — на кнопке
const filterCount = computed(
  () => [selectedSource.value, selectedStores.value != null, formattedDateRange.value].filter(Boolean).length
);
const hasFilters = computed(() => !!selectedStatus.value || filterCount.value > 0);

// Период: календарь отдаёт даты, фильтр ждёт строки YYYY-MM-DD
const onPeriod = (range: DateRange) => {
  if (!range.start || !range.end) return;
  selectPeriod(range);
  filtersOpen.value = false;
};
const onReset = () => {
  filtersOpen.value = false;
  resetFilters();
};

const { addItem, openOrder, manageOrder } = useOrdersActions(canWrite, (id) => uncheck(id));
const { onRequest } = useOrdersPagination();
const { getStatusClass, statusLabel, updateStatuses } = useOrdersStatus(statusOptions, store);
const updatingStatuses = reactive(new Set<string>());

// Как было в старом множественном выборе: снятая отметка убирается, новая — в конец (последняя = текущий статус)
const applyStatus = async (row: OrderListRow, value: OrderStatusKey) => {
  if (updatingStatuses.has(row.id)) return;
  if (row.activeStatuses.length === 1 && row.activeStatuses[0] === value) return toast.info(tr("У заказа должен остаться хотя бы один статус"));
  updatingStatuses.add(row.id);
  const previous = row.activeStatuses;
  const previousStatus = row.status;
  row.activeStatuses = row.activeStatuses.includes(value)
    ? row.activeStatuses.filter((s) => s !== value)
    : [...row.activeStatuses, value];
  // Сервер отказал (сеть, нет права, заказ уже отменён) — возвращаем строку как была.
  row.status = row.activeStatuses.at(-1) ?? null;
  try {
    if (!(await updateStatuses(row))) {
      row.activeStatuses = previous;
      row.status = previousStatus;
    }
  } finally {
    updatingStatuses.delete(row.id);
  }
};
// «Отменён» — только с правом удаления и отмены; отмена окончательная, поэтому с подтверждением
const editableStatusOptions = canArchive ? statusOptions : statusOptions.filter((o) => o.value !== "cancelled");
const toggleStatus = (row: OrderListRow, value: OrderStatusKey) =>
  value === "cancelled"
    ? confirmDelete(
        tr("Отменить заказ «{0}»? Камень со склада вернётся на склад, приехавший под заказ — в «Приход». Изменить заказ после отмены будет нельзя.", [row.name]),
        () => applyStatus(row, value),
        { title: tr("Отмена заказа"), okLabel: tr("Отменить заказ") }
      )
    : applyStatus(row, value);

// Действия над отмеченными заказами (на архивной странице без права архива делать нечего — галочек нет).
const { checked: checkedKeys, busy: bulkBusy, getChecked, run, uncheck } = useCheckedRows(
  "orders",
  () => rows.value,
  async (id) => {
    const row = await store.fetchListRow(id);
    return !!row.archivedAt === showArchive.value ? row : null;
  }
);
const checked = computed({
  get: () => (canArchive || (canWrite && !showArchive.value) ? checkedKeys.value : undefined),
  set: (keys) => (checkedKeys.value = keys ?? []),
});

const bulk = async (list: OrderListRow[], action: (row: OrderListRow) => Promise<unknown>) => {
  await run(list, action);
  await store.reloadPage();
};

// Отмена — только по одному заказу: она окончательная
const bulkStatusOptions = statusOptions.filter((o) => o.value !== "cancelled");
const bulkStatus = async ({ value, label }: OrderStatusOption) => {
  const checkedRows = await getChecked();
  if (!checkedRows.length) return;
  const list = checkedRows.filter((r) => r.status !== "cancelled" && r.status !== value);
  const skipped = checkedRows.length - list.length;
  if (!list.length) return toast.info(tr("Отмеченные заказы отменены или уже в этом статусе"));
  confirmDelete(
    tr("Статус «{0}» получат заказы: {1}. По каждому уйдут уведомления в Telegram.", [label, list.length]) +
      (skipped ? " " + tr("Пропущены отменённые и те, что уже в этом статусе: {0}.", [skipped]) : ""),
    () => bulk(list, (r) => store.putStatuses(r.id, [...r.activeStatuses.filter((s) => s !== value), value], r.name)),
    { title: tr("Смена статуса"), okLabel: tr("Поставить статус") }
  );
};
const bulkArchive = async () => {
  const list = await getChecked();
  if (!list.length) return;
  if (showArchive.value) return bulk(list, (r) => store.putArchived(r.id, false));
  const stock = list.some((r) => r.status !== "completed" && r.status !== "cancelled") ? tr(" Камень со склада вернётся на склад, приехавший под заказ — в «Приход».") : "";
  confirmDelete(
    tr("Перенести в архив заказы: {0}?{1}", [list.length, stock]),
    () => bulk(list, (r) => store.putArchived(r.id, true)),
    { title: tr("Архивация заказа"), okLabel: tr("В архив") }
  );
};

useOrdersStoreInit(filters.applyFilters);

// Заказ в панели справа: открывается по клику на строку, по умолчанию закрыта.
const selected = ref<OrderListRow | null>(null);
const inlinePanel = useMediaQuery("(min-width: 1280px)");
// Список перезапросили (фильтр, страница, удаление): в панели — та же строка из нового списка, нет её — панель закрывается.
watch(rows, (list) => {
  if (selected.value) selected.value = list.find((r) => r.id === selected.value?.id) ?? null;
});
const detailsProps = computed(() => {
  const row = selected.value as OrderListRow;
  return {
    row,
    statusLabel: row?.isDraft ? tr("Черновик") : statusLabel(row?.status),
    statusClass: getStatusClass(row?.isDraft ? null : row?.status),
    canManage: canWrite && (canArchive || !!row?.isDraft),
    onClose: () => (selected.value = null),
    onOpen: () => openOrder(row),
    onManage: () => manageOrder(row),
  };
});

const clientName = (row: OrderListRow) => `${row.first_name ?? ""} ${row.second_name ?? ""}`.trim();
const avatarClass = "grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold text-white";

// Оплата по остатку: 0 — оплачен, есть предоплата — частично, иначе — не оплачен
const payment = (row: OrderListRow) => {
  if (toNumber(row.pay) <= 0) return { icon: Check, color: "text-success", label: tr("Оплачен") };
  if (toNumber(row.prepayment) > 0) return { icon: Clock, color: "text-warning", label: tr("Остаток {0}", [formatUAH(row.pay)]) };
  return { icon: X, color: "text-destructive", label: tr("Не оплачен") };
};

// Колонки. При открытой панели — короткий набор, как в референсе: остальное видно в панели.
const compactColumns = ["order_number", "client", "payment", "totalPrice", "status", "action"];
const columns = computed<ListColumn[]>(() => {
  const all: ListColumn[] = [
    { name: "order_number", label: tr("Заказ"), skeleton: "order" },
    { name: "client", label: tr("Клиент"), skeleton: "client" },
    { name: "name", label: tr("Название") },
    { name: "payment", label: tr("Оплата") },
    { name: "prepayment", label: tr("Предоплата"), class: "text-right tabular-nums", skeleton: "amount" },
    { name: "totalPrice", label: tr("Сумма"), class: "text-right tabular-nums font-semibold", skeleton: "amount" },
    { name: "status", label: tr("Статус"), skeleton: "badge" },
    { name: "dates", label: tr("Сроки") },
    { name: "source", label: tr("Источник") },
    { name: "storeAddress", label: tr("Магазин") },
    ...(canWrite ? [{ name: "action", label: "", class: "w-12 text-right", skeleton: "action" as const }] : []),
  ];
  return inlinePanel.value && selected.value ? all.filter((col) => compactColumns.includes(col.name)) : all;
});
</script>

<style scoped>
.status-trigger {
  gap: 4px;
  cursor: pointer;
}
.status-dot {
  background: var(--pill);
}

.field {
  display: grid;
  gap: 6px;
  font-size: var(--text-13);
  color: var(--muted-foreground);
}
.field__control {
  height: 40px;
  justify-content: flex-start;
  border-radius: 10px;
  color: var(--foreground);
  font-size: var(--text-sm);
  font-weight: 400;
}
</style>
