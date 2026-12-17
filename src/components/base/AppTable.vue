<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any -- строки любой формы, как было у q-table */
import { computed, ref } from "vue";
import { useMediaQuery } from "@vueuse/core";
import { ArrowDown, ArrowUp, ChevronDown, ChevronLeft, ChevronRight, FilePen, Inbox, Trash2 } from "@/lib/icons";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import DialogHead from "@/components/base/DialogHead.vue";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import NothingFound from "@/components/base/NothingFound.vue";
import { pending } from "@/services/loading";
import { useSmoothLoading } from "@/composables/useSmoothLoading";
import type { TableColumn } from "@/types/table";
import { tr } from "@/i18n";

type Row = Record<string, any>;

// rowsPerPage 0 — все строки. rowsNumber задан — пагинация на сервере: таблица не режет и не сортирует, а шлёт request.
export interface TablePagination {
  page?: number;
  rowsPerPage?: number;
  rowsNumber?: number;
  sortBy?: string | null;
  descending?: boolean;
}

// Строка списка на телефоне
export interface RowCard {
  title: string;
  text?: string;
  note?: string;
}

// Таблица в стиле референса: шапка на подложке, скелетон при первой загрузке, полоса при обновлении, пустое состояние, пагинация.
// Слоты: body-cell-<name> / body-cell — содержимое ячейки; body — вся строка (свои <TableRow>/<TableCell>).
const props = withDefaults(
  defineProps<{
    rows: Row[];
    columns: TableColumn[];
    rowKey?: string | ((row: Row) => string | number);
    hideBottom?: boolean;
    loading?: boolean;
    noDataLabel?: string;
    /** включён поиск или фильтр: пустая таблица — «Ничего не найдено» и кнопка сброса */
    filtered?: boolean;
    rowClass?: (row: Row) => string | false | null | undefined;
    /** передан — на телефоне вместо таблицы список; нажатие шлёт open, окно строки открывает opened */
    card?: (row: Row) => RowCard;
  }>(),
  { rowKey: "id", loading: undefined, noDataLabel: tr("Нет данных"), rowClass: undefined, card: undefined }
);
const emit = defineEmits<{ request: [{ pagination: TablePagination }]; reset: []; open: [row: Row]; remove: [row: Row] }>();
const model = defineModel<TablePagination>("pagination");
// Ключи отмеченных строк. Передан — слева появляются галочки (кроме таблиц со своим слотом body)
const selected = defineModel<(string | number)[]>("selected");
// Ключ строки, открытой в окне на телефоне: поля — те же слоты ячеек, друг под другом
const opened = defineModel<string | number | null>("opened");

defineSlots<
  {
    body?: (p: { row: Row; cols: TableColumn[]; rowIndex: number }) => any;
    "no-data"?: () => any;
    "body-cell"?: (p: { row: Row; col: TableColumn; value: any; rowIndex: number }) => any;
  } & Record<`body-cell-${string}`, (p: { row: Row; col: TableColumn; value: any; rowIndex: number }) => any>
>();

const local = ref<TablePagination>({});
const pg = computed<TablePagination>(() => ({ page: 1, rowsPerPage: 10, ...local.value, ...model.value }));
const isServer = computed(() => pg.value.rowsNumber != null);
const busy = computed(() => props.loading ?? pending.value > 0);
// Скелетон: в пустой таблице — всегда при загрузке; с данными — если загрузку передали явно (:loading), например при смене вкладки
const loader = useSmoothLoading(() => busy.value);
const showSkeleton = computed(() => loader.value && (!props.rows.length || props.loading !== undefined));

const setPagination = (patch: TablePagination) => {
  const next = { ...pg.value, ...patch };
  if (isServer.value) return emit("request", { pagination: next });
  local.value = next;
  model.value = next;
};

const raw = (row: Row, col: TableColumn) =>
  typeof col.field === "function" ? col.field(row) : row[col.field ?? col.name];
const display = (row: Row, col: TableColumn) => {
  const value = raw(row, col);
  return col.format ? col.format(value, row) : value;
};

const sorted = computed(() => {
  const { sortBy, descending } = pg.value;
  const col = props.columns.find((c) => c.name === sortBy);
  if (isServer.value || !col) return props.rows;
  const dir = descending ? -1 : 1;
  return [...props.rows].sort((a, b) => {
    const x = raw(a, col);
    const y = raw(b, col);
    if (x === y) return 0;
    if (x === null || x === undefined) return 1;
    if (y === null || y === undefined) return -1;
    const nx = Number(x);
    const ny = Number(y);
    return (!isNaN(nx) && !isNaN(ny) ? nx - ny : String(x).localeCompare(String(y), "ru")) * dir;
  });
});

const total = computed(() => (isServer.value ? pg.value.rowsNumber! : props.rows.length));
const perPage = computed(() => pg.value.rowsPerPage || total.value || 1);
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / perPage.value)));
const page = computed(() => Math.min(pg.value.page ?? 1, pageCount.value));
const visible = computed(() => {
  if (isServer.value || !pg.value.rowsPerPage) return sorted.value;
  const start = (page.value - 1) * perPage.value;
  return sorted.value.slice(start, start + perPage.value);
});
const firstIndex = computed(() => (page.value - 1) * perPage.value); // номер строки сквозной по страницам

const rangeLabel = computed(() => {
  const from = (page.value - 1) * perPage.value + 1;
  return tr("{0}–{1} из {2}", [from, Math.min(page.value * perPage.value, total.value), total.value]);
});
// Номера страниц: первая, последняя и соседние с текущей, между ними «…»
const pages = computed(() => {
  const list: (number | "…")[] = [];
  for (let p = 1; p <= pageCount.value; p++) {
    if (p === 1 || p === pageCount.value || Math.abs(p - page.value) <= 1) list.push(p);
    else if (list[list.length - 1] !== "…") list.push("…");
  }
  return list;
});

const phone = useMediaQuery("(max-width: 639.98px)");
const asCards = computed(() => !!props.card && phone.value && visible.value.length > 0 && !showSkeleton.value);
const openedIndex = computed(() => (opened.value == null ? -1 : sorted.value.findIndex((r, i) => keyOf(r, i) === opened.value)));
const openedRow = computed(() => (props.card && phone.value ? sorted.value[openedIndex.value] : undefined));
const fieldColumns = computed(() => props.columns.filter((c) => !["accountNumber", "delete"].includes(c.name)));
// Фокус на само окно, а не в первое поле: иначе клавиатура сразу закрывает половину экрана
const focusDialog = (event: Event) => {
  event.preventDefault();
  (event.target as HTMLElement).focus();
};

const toggleSort = (col: TableColumn) => {
  if (!col.sortable) return;
  const same = pg.value.sortBy === col.name;
  setPagination({ sortBy: same && pg.value.descending ? null : col.name, descending: same && !pg.value.descending, page: 1 });
};

const keyOf = (row: Row, i: number) => (typeof props.rowKey === "function" ? props.rowKey(row) : (row[props.rowKey] ?? i));
const allChecked = computed(() => visible.value.length > 0 && visible.value.every((r, i) => selected.value?.includes(keyOf(r, i))));
const toggle = (keys: (string | number)[], on: boolean) =>
  (selected.value = on ? [...new Set([...selected.value!, ...keys])] : selected.value!.filter((k) => !keys.includes(k)));
// «Действия» прилипают к правому краю (от 768px): таблица скроллится вбок, а кнопки видны всегда
const stickyClass = (col: TableColumn) => col.name === "delete" && "app-table__sticky";
const alignClass = (col: TableColumn) => (col.align === "right" ? "text-right" : col.align === "center" ? "text-center" : "");
const skeletonWidths = ["w-24", "w-16", "w-28", "w-12", "w-20", "w-14"];
// Форма заглушки по колонке: номер — короткая, название — две строки, действия — кружки, остальное — полоса
const skeletonKind = (col: TableColumn, c: number) =>
  c === 0 && /number|accountNumber|index/i.test(col.name) ? "index" : col.name === "name" ? "title" : /delete|action|move/.test(col.name) ? "actions" : "bar";
</script>

<template>
  <div class="app-table flex flex-col gap-4">
    <div class="@container relative">
      <div v-if="busy && rows.length && !showSkeleton" class="app-table__progress" aria-hidden="true" />
      <div v-if="asCards" class="flex flex-col">
        <label v-if="selected" class="text-muted-foreground flex items-center gap-3 border-b px-1 pb-3 text-sm">
          <Checkbox :model-value="allChecked" :aria-label="$t('Отметить все на странице')" @update:model-value="(on) => toggle(visible.map(keyOf), on === true)" />
          {{ $t("Отметить все на странице") }}
        </label>
        <ul>
          <li v-for="(row, i) in visible" :key="keyOf(row, i)" class="flex items-center gap-3 border-b px-1 last:border-b-0" :class="rowClass?.(row)">
            <Checkbox v-if="selected" :model-value="selected.includes(keyOf(row, i))" :aria-label="$t('Отметить строку')" @update:model-value="(on) => toggle([keyOf(row, i)], on === true)" />
            <button type="button" class="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 text-left" @click="emit('open', row)">
              <span class="min-w-0 flex-1">
                <span class="block font-medium break-words">{{ card!(row).title }}</span>
                <span v-if="card!(row).text" class="text-muted-foreground block text-xs break-words">{{ card!(row).text }}</span>
              </span>
              <span v-if="card!(row).note" class="shrink-0 text-sm tabular-nums">{{ card!(row).note }}</span>
              <ChevronRight class="text-muted-foreground size-4 shrink-0" />
            </button>
          </li>
        </ul>
      </div>
      <Table v-else class="border-separate border-spacing-0">
        <TableHeader class="app-table__head">
          <TableRow class="border-0 hover:bg-transparent">
            <TableHead v-if="selected" class="w-10">
              <label class="-m-2 inline-flex cursor-pointer p-2 align-middle">
                <Checkbox :model-value="allChecked" :disabled="!visible.length" :aria-label="$t('Отметить все на странице')" @update:model-value="(on) => toggle(visible.map(keyOf), on === true)" />
              </label>
            </TableHead>
            <TableHead
              v-for="col in columns"
              :key="col.name"
              :class="[alignClass(col), stickyClass(col), col.headerClasses, col.sortable && 'cursor-pointer select-none hover:text-foreground']"
              :style="col.style"
              :aria-sort="pg.sortBy === col.name ? (pg.descending ? 'descending' : 'ascending') : undefined"
              @click="toggleSort(col)"
            >
              <span class="inline-flex items-center gap-1">
                {{ col.label }}
                <component :is="pg.descending ? ArrowDown : ArrowUp" v-if="pg.sortBy === col.name" class="size-3.5" />
              </span>
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          <!-- Первая загрузка: скелетон -->
          <template v-if="showSkeleton">
            <TableRow v-for="i in 6" :key="i" class="appear hover:bg-transparent">
              <TableCell v-if="selected"><Skeleton class="size-4 rounded-[4px]" /></TableCell>
              <TableCell v-for="(col, c) in columns" :key="col.name">
                <Skeleton v-if="skeletonKind(col, c) === 'index'" class="h-4 w-6 rounded-full" />
                <div v-else-if="skeletonKind(col, c) === 'title'" class="flex flex-col gap-2">
                  <Skeleton class="h-3.5 rounded-full" :class="i % 2 ? 'w-32' : 'w-40'" />
                  <Skeleton class="h-3 w-20 rounded-full opacity-60" />
                </div>
                <div v-else-if="skeletonKind(col, c) === 'actions'" class="flex gap-2">
                  <Skeleton class="size-8 rounded-full" />
                  <Skeleton class="size-8 rounded-full" />
                </div>
                <Skeleton v-else class="h-3.5 rounded-full" :class="skeletonWidths[(c + i) % skeletonWidths.length]" />
              </TableCell>
            </TableRow>
          </template>

          <TableRow v-else-if="!rows.length" class="hover:bg-transparent">
            <TableCell :colspan="columns.length + (selected ? 1 : 0)" class="h-48 text-center">
              <!-- по центру видимой части: таблица бывает шире экрана -->
              <div class="text-muted-foreground sticky left-2 flex w-[calc(100cqw-1rem)] flex-col items-center gap-3">
                <span class="bg-secondary grid size-12 place-items-center rounded-2xl"><Inbox class="size-6" /></span>
                <NothingFound v-if="filtered" @reset="emit('reset')" />
                <slot v-else name="no-data">{{ noDataLabel }}</slot>
              </div>
            </TableCell>
          </TableRow>

          <template v-for="(row, i) in visible" v-else :key="keyOf(row, i)">
            <slot name="body" :row="row" :cols="columns" :row-index="firstIndex + i">
              <TableRow class="appear" :class="rowClass?.(row)">
                <TableCell v-if="selected">
                  <label class="-m-2 inline-flex cursor-pointer p-2 align-middle">
                    <Checkbox :model-value="selected.includes(keyOf(row, i))" :aria-label="$t('Отметить строку')" @update:model-value="(on) => toggle([keyOf(row, i)], on === true)" />
                  </label>
                </TableCell>
                <TableCell v-for="col in columns" :key="col.name" :class="[alignClass(col), stickyClass(col), col.classes]" :style="col.style">
                  <slot
                    :name="`body-cell-${col.name}`"
                    :row="row"
                    :col="col"
                    :value="display(row, col)"
                    :row-index="firstIndex + i"
                  >
                    <slot name="body-cell" :row="row" :col="col" :value="display(row, col)" :row-index="firstIndex + i">
                      {{ display(row, col) }}
                    </slot>
                  </slot>
                </TableCell>
              </TableRow>
            </slot>
          </template>
        </TableBody>
      </Table>
    </div>

    <!-- Пагинация как в референсе: слева диапазон и размер страницы, справа номера страниц -->
    <div v-if="!hideBottom && total" class="text-muted-foreground flex flex-wrap items-center justify-between gap-3 text-sm">
      <div class="flex items-center gap-2">
        <span class="tabular-nums">{{ rangeLabel }}</span>
        <span>· {{ $t("строк на странице") }}</span>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button variant="secondary" size="sm" class="h-8 gap-1 rounded-lg px-2.5">
              {{ pg.rowsPerPage || $t("Все") }}<ChevronDown class="size-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem v-for="n in [10, 25, 50, 0]" :key="n" @select="setPagination({ rowsPerPage: n, page: 1 })">
              {{ n || $t("Все") }}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <nav v-if="pageCount > 1" class="flex items-center gap-1.5" :aria-label="$t('Страницы')">
        <Button variant="ghost" size="icon-sm" :aria-label="$t('Предыдущая страница')" :disabled="page <= 1" @click="setPagination({ page: page - 1 })">
          <ChevronLeft />
        </Button>
        <template v-for="(p, i) in pages" :key="i">
          <span v-if="p === '…'" class="grid size-8 place-items-center">…</span>
          <Button
            v-else
            :variant="p === page ? 'secondary' : 'ghost'"
            size="icon-sm"
            class="tabular-nums"
            :class="p === page && 'text-foreground border-border border font-semibold'"
            :aria-current="p === page ? 'page' : undefined"
            @click="setPagination({ page: p })"
          >
            {{ p }}
          </Button>
        </template>
        <Button
          variant="ghost"
          size="icon-sm"
          :aria-label="$t('Следующая страница')"
          :disabled="page >= pageCount"
          @click="setPagination({ page: page + 1 })"
        >
          <ChevronRight />
        </Button>
      </nav>
    </div>

    <Dialog v-if="card" :open="!!openedRow" @update:open="(on) => !on && (opened = null)">
      <DialogContent v-if="openedRow" class="max-h-[90dvh] overflow-y-auto outline-none" @open-auto-focus="focusDialog">
        <DialogHead :icon="FilePen" :title="card(openedRow).title" />
        <div class="row-fields flex flex-col gap-4">
          <div v-for="col in fieldColumns" :key="col.name" class="flex flex-col gap-1.5">
            <span class="text-muted-foreground text-sm">{{ col.label }}</span>
            <slot :name="`body-cell-${col.name}`" :row="openedRow" :col="col" :value="display(openedRow, col)" :row-index="openedIndex">
              <slot name="body-cell" :row="openedRow" :col="col" :value="display(openedRow, col)" :row-index="openedIndex">
                {{ display(openedRow, col) }}
              </slot>
            </slot>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" class="text-destructive hover:text-destructive" @click="emit('remove', openedRow)"><Trash2 />{{ $t("Удалить") }}</Button>
          <Button type="button" @click="opened = null">{{ $t("Готово") }}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<style scoped>
/* Шапка на подложке со скруглением, строки — с тонкой линией, как в референсе */
.app-table :deep(thead th) {
  height: 46px;
  padding-inline: 14px;
  background: var(--secondary);
  color: var(--muted-foreground);
  font-size: var(--text-13);
  font-weight: 500;
}
.app-table :deep(thead th:first-child) {
  border-radius: 12px 0 0 12px;
}
.app-table :deep(thead th:last-child) {
  border-radius: 0 12px 12px 0;
}
.app-table :deep(tbody td) {
  height: 58px;
  padding-inline: 14px;
}
/* border-separate (иначе скругление шапки не рисуется) — линии между строками на ячейках */
.app-table :deep(tbody tr) {
  border-bottom: 0;
}
.app-table :deep(tbody tr:not(:last-child) td) {
  border-bottom: 1px solid var(--border);
}
.app-table :deep(tbody tr:hover) {
  background: var(--secondary);
}

/* На телефоне колонка не прилипает — заняла бы пол-экрана; таблица просто скроллится вбок */
@media (min-width: 768px) {
  .app-table :deep(.app-table__sticky) {
    position: sticky;
    right: 0;
    z-index: 1;
  }
  /* --secondary полупрозрачный: под ним непрозрачный --card, иначе сквозь колонку видно соседние */
  .app-table :deep(td.app-table__sticky) {
    background: var(--card);
    box-shadow: -8px 0 8px -8px rgb(0 0 0 / 0.25);
  }
  .app-table :deep(th.app-table__sticky),
  .app-table :deep(tbody tr:hover td.app-table__sticky) {
    background: linear-gradient(var(--secondary), var(--secondary)), var(--card);
  }
}

.app-table__progress {
  position: absolute;
  inset: 45px 0 auto;
  z-index: 1;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--success), transparent);
  background-size: 40% 100%;
  background-repeat: no-repeat;
  animation:
    app-table-progress 1s ease-in-out infinite,
    appear 0.2s ease 0.3s both; /* не мигать на быстрых запросах */
}
@keyframes app-table-progress {
  from {
    background-position: -40% 0;
  }
  to {
    background-position: 140% 0;
  }
}
</style>
