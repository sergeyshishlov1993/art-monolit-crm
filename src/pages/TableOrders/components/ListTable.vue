<script setup lang="ts" generic="T extends object">
import { computed } from "vue";
import { ChevronDown, ChevronLeft, ChevronRight, Inbox } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import NothingFound from "@/components/base/NothingFound.vue";
import { Skeleton } from "@/components/ui/skeleton";
import { useSmoothLoading } from "@/composables/useSmoothLoading";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { tr } from "@/i18n";

// Колонка: skeleton — форма заглушки, повторяет настоящую ячейку
export type ListColumn = {
  name: string;
  label: string;
  class?: string;
  skeleton?: "order" | "client" | "badge" | "amount" | "action" | "text";
};
type Pagination = { page: number; rowsPerPage: number; rowsNumber: number };

// Таблица списков заказов и просчётов: шапка на подложке, строка выбирается кликом, пагинация на сервере
const props = defineProps<{
  columns: ListColumn[];
  rows: T[];
  rowKey: (row: T, index: number) => string | number;
  selected?: T | null;
  loading: boolean;
  emptyText: string;
  /** включён поиск или фильтр: пустой список — «Ничего не найдено» и кнопка сброса */
  filtered?: boolean;
  pagination: Pagination;
  /** какие строки можно отметить (по умолчанию все) */
  checkable?: (row: T) => boolean;
}>();
const emit = defineEmits<{ select: [row: T]; page: [page: number, perPage: number]; reset: [] }>();
// Ключи отмеченных строк. Передан — слева появляются галочки
const checked = defineModel<(string | number)[]>("checked");
defineSlots<{ cell: (p: { row: T; col: ListColumn; index: number }) => unknown }>();

const pageCount = computed(() => Math.max(1, Math.ceil(props.pagination.rowsNumber / props.pagination.rowsPerPage)));
const rangeLabel = computed(() => {
  const { page, rowsPerPage: per, rowsNumber: total } = props.pagination;
  return tr("{0}–{1} из {2}", [(page - 1) * per + 1, Math.min(page * per, total), total]);
});
const goTo = (page: number, perPage = props.pagination.rowsPerPage) => emit("page", page, perPage);
const checkableKeys = computed(() =>
  props.rows.flatMap((row, i) => (props.checkable?.(row) ?? true) ? [props.rowKey(row, i)] : [])
);
const allChecked = computed(() => checkableKeys.value.length > 0 && checkableKeys.value.every((k) => checked.value?.includes(k)));
const toggle = (keys: (string | number)[], on: boolean) =>
  (checked.value = on ? [...new Set([...checked.value!, ...keys])] : checked.value!.filter((k) => !keys.includes(k)));
const skeletonWidths = ["w-28", "w-20", "w-24", "w-16"];
// при любой загрузке (смена статуса, страницы, фильтра) — скелетон вместо строк, без мигания
const showSkeleton = useSmoothLoading(() => props.loading);
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="@container relative">
      <div v-if="loading && rows.length && !showSkeleton" class="loading-line" aria-hidden="true" />
      <Table class="list-table border-separate border-spacing-0">
        <TableHeader>
          <TableRow class="border-0 hover:bg-transparent">
            <TableHead v-if="checked" class="w-10">
              <label class="-m-2 inline-flex cursor-pointer p-2 align-middle">
                <Checkbox :model-value="allChecked" :disabled="!checkableKeys.length" :aria-label="$t('Отметить все на странице')" @update:model-value="(on) => toggle(checkableKeys, on === true)" />
              </label>
            </TableHead>
            <TableHead v-for="col in columns" :key="col.name" :class="col.class">{{ col.label }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <!-- Скелетон: форма как у настоящих ячеек -->
          <template v-if="showSkeleton">
            <TableRow v-for="i in 6" :key="i" class="appear hover:bg-transparent" aria-hidden="true">
              <TableCell v-if="checked"><Skeleton class="size-4 rounded-[4px]" /></TableCell>
              <TableCell v-for="(col, c) in columns" :key="col.name" :class="col.class">
                <div v-if="col.skeleton === 'order'" class="grid gap-1.5">
                  <Skeleton class="h-4 w-16" />
                  <Skeleton class="h-3 w-20" />
                </div>
                <div v-else-if="col.skeleton === 'client'" class="flex items-center gap-3">
                  <Skeleton class="size-9 shrink-0 rounded-full" />
                  <div class="grid gap-1.5">
                    <Skeleton class="h-4" :class="i % 2 ? 'w-32' : 'w-24'" />
                    <Skeleton class="h-3 w-24" />
                  </div>
                </div>
                <Skeleton v-else-if="col.skeleton === 'badge'" class="h-6 w-24 rounded-md" />
                <Skeleton v-else-if="col.skeleton === 'amount'" class="ml-auto h-4 w-20" />
                <Skeleton v-else-if="col.skeleton === 'action'" class="ml-auto size-7 rounded-full" />
                <Skeleton v-else class="h-4" :class="skeletonWidths[(i + c) % skeletonWidths.length]" />
              </TableCell>
            </TableRow>
          </template>

          <TableRow v-else-if="!rows.length" class="hover:bg-transparent">
            <TableCell :colspan="columns.length + (checked ? 1 : 0)" class="h-48 text-center">
              <!-- по центру видимой части: таблица бывает шире экрана -->
              <div class="text-muted-foreground sticky left-2 flex w-[calc(100cqw-1rem)] flex-col items-center gap-2">
                <Inbox class="size-8 opacity-60" />
                <NothingFound v-if="filtered" @reset="emit('reset')" />
                <template v-else>{{ emptyText }}</template>
              </div>
            </TableCell>
          </TableRow>

          <TableRow
            v-for="(row, index) in rows"
            v-else
            :key="rowKey(row, index)"
            tabindex="0"
            class="appear cursor-pointer"
            :data-state="selected === row ? 'selected' : undefined"
            @click="emit('select', row)"
            @keydown.enter.self="emit('select', row)"
          >
            <!-- клик по галочке не открывает строку -->
            <TableCell v-if="checked" class="cursor-default" @click.stop @keydown.enter.stop>
              <label v-if="checkable?.(row) ?? true" class="-m-2 inline-flex cursor-pointer p-2 align-middle">
                <Checkbox :model-value="checked.includes(rowKey(row, index))" :aria-label="$t('Отметить строку')" @update:model-value="(on) => toggle([rowKey(row, index)], on === true)" />
              </label>
            </TableCell>
            <TableCell v-for="col in columns" :key="col.name" :class="col.class">
              <slot name="cell" :row="row" :col="col" :index="index" />
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <!-- Пагинация на сервере: страница и размер страницы уходят в запрос -->
    <div v-if="pagination.rowsNumber" class="text-muted-foreground flex flex-wrap items-center justify-end gap-4 text-sm">
      <div class="flex items-center gap-1">
        {{ $t("На странице") }}
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button variant="ghost" size="sm">{{ pagination.rowsPerPage }}<ChevronDown /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem v-for="n in [10, 25, 50]" :key="n" @select="goTo(1, n)">{{ n }}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <span class="tabular-nums">{{ rangeLabel }}</span>
      <div class="flex gap-1">
        <Button
          variant="outline"
          size="icon-sm"
          :aria-label="$t('Предыдущая страница')"
          :disabled="pagination.page <= 1"
          @click="goTo(pagination.page - 1)"
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          :aria-label="$t('Следующая страница')"
          :disabled="pagination.page >= pageCount"
          @click="goTo(pagination.page + 1)"
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Таблица без карточки: шапка на подложке, тонкая линия между строками, заливка при наведении */
.list-table :deep(th) {
  height: 46px;
  padding-inline: 14px;
  background: var(--secondary);
  color: var(--muted-foreground);
  font-size: var(--text-13);
  font-weight: 500;
}
.list-table :deep(th:first-child) {
  border-radius: 12px 0 0 12px;
}
.list-table :deep(th:last-child) {
  border-radius: 0 12px 12px 0;
}
.list-table :deep(td) {
  height: 60px;
  padding-inline: 14px;
}
/* таблица separate: линия у ячеек, иначе не скруглить шапку */
.list-table :deep(tbody tr) {
  border: 0;
}
.list-table :deep(tbody td) {
  border-bottom: 1px solid var(--border);
}
.list-table :deep(tbody tr:last-child td) {
  border-bottom: 0;
}
.list-table :deep(tbody tr:hover),
.list-table :deep(tbody tr[data-state="selected"]) {
  background: var(--secondary);
}
.list-table :deep(tbody tr:focus-visible) {
  outline: 2px solid var(--ring);
  outline-offset: -2px;
}

.loading-line {
  position: absolute;
  inset: 45px 0 auto;
  z-index: 1;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--success), transparent);
  background-size: 40% 100%;
  background-repeat: no-repeat;
  animation:
    loading-line 1s ease-in-out infinite,
    appear 0.2s ease 0.3s both; /* не мигать на быстрых запросах */
}
@keyframes loading-line {
  from {
    background-position: -40% 0;
  }
  to {
    background-position: 140% 0;
  }
}
</style>
