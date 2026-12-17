<template>
  <Sheet :open="props.showFilters" @update:open="(open) => !open && emit('update:showFilters', false)">
    <SheetContent side="right" class="w-full gap-0 p-0 sm:max-w-[420px]">
      <SheetHeader class="border-b px-6 py-5">
        <DialogHead :icon="SlidersHorizontal" :title="$t('Все фильтры')" :description="$t('Количество и сумма заказов по выбранным фильтрам')" />
      </SheetHeader>

      <div class="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
        <label class="field">
          <span>{{ $t("Период") }}</span>
          <Popover v-model:open="periodOpen">
            <PopoverTrigger as-child>
              <Button variant="secondary" class="field__control">
                <CalendarDays />{{ formattedDateRange || $t("Выберите период") }}
              </Button>
            </PopoverTrigger>
            <PopoverContent class="w-auto p-0" align="start">
              <RangeCalendar v-model="period" :locale="dateLocale" :week-starts-on="1" @update:model-value="onPeriod" />
            </PopoverContent>
          </Popover>
        </label>

        <label class="field">
          <span>{{ $t("Статус") }}</span>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button variant="secondary" class="field__control">
                {{ statusOptions?.find((option) => option.value === selectedStatus)?.label || $t("Все") }}<ChevronDown class="ml-auto" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" class="w-(--reka-dropdown-menu-trigger-width)">
              <DropdownMenuRadioGroup
                :model-value="selectedStatus ?? ''"
                @update:model-value="(value) => selectStatus(String(value))"
              >
                <DropdownMenuRadioItem value="">{{ $t("Все") }}</DropdownMenuRadioItem>
                <DropdownMenuRadioItem v-for="opt in statusOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </label>

        <label v-if="props.isAllStores" class="field">
          <span>{{ $t("Магазины") }}</span>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button variant="secondary" class="field__control">
                {{ $td(storeOptions?.find((s) => s.id === selectedStores)?.name) || $t("Все") }}<ChevronDown class="ml-auto" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" class="w-(--reka-dropdown-menu-trigger-width)">
              <DropdownMenuRadioGroup :model-value="selectedStores ?? ''" @update:model-value="handleStoreChange">
                <DropdownMenuRadioItem v-for="opt in storeOptions" :key="opt.id ?? ''" :value="opt.id ?? ''">{{ $td(opt.name) }}</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </label>

        <label class="field">
          <span>{{ $t("Источник") }}</span>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button variant="secondary" class="field__control">{{ $td(selectedSource) || $t("Все") }}<ChevronDown class="ml-auto" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" class="w-(--reka-dropdown-menu-trigger-width)">
              <DropdownMenuRadioGroup :model-value="selectedSource" @update:model-value="(v) => selectSource(String(v))">
                <DropdownMenuRadioItem v-for="opt in sourceOptions" :key="opt" :value="opt">{{ $td(opt) }}</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </label>

        <div class="bg-secondary mt-1 grid gap-2.5 rounded-xl border p-4 text-sm">
          <div class="flex justify-between">
            <span class="text-muted-foreground">{{ $t("Количество заказов") }}</span>
            <span class="font-semibold">{{ props.totalOrders }} {{ $t("шт") }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-muted-foreground">{{ $t("Общая сумма заказов") }}</span>
            <span class="font-semibold">{{ props.formattedTotalSum }}</span>
          </div>
        </div>
      </div>

      <SheetFooter class="bg-secondary/40 flex-row justify-end gap-2 border-t px-6 py-4">
        <Button variant="ghost" class="text-destructive hover:text-destructive" @click="resetFilters"><X class="size-5" />{{ $t("Сбросить") }}</Button>
        <Button @click="handlerCalculationOrder"><Calculator />{{ $t("Пересчитать") }}</Button>
      </SheetFooter>
    </SheetContent>
  </Sheet>
</template>

<script setup lang="ts">
import { dateLocale } from "@/i18n";
import { ref, watch } from "vue";
import type { DateRange } from "reka-ui";
import { CalendarDays, Calculator, ChevronDown, SlidersHorizontal, X } from "@/lib/icons";
import DialogHead from "@/components/base/DialogHead.vue";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RangeCalendar } from "@/components/ui/range-calendar";
import { Sheet, SheetContent, SheetFooter, SheetHeader } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { OrderStatusOption, useOrdersFilters } from "../composables/useOrdersFilters";
import type { StoreOption } from "@/stores/Owner";

const props = defineProps<{
  filters: ReturnType<typeof useOrdersFilters>;
  showFilters?: boolean;
  totalOrders?: number;
  formattedTotalSum?: string;
  storeOptions?: StoreOption[];
  sourceOptions?: string[];
  statusOptions?: OrderStatusOption[];
  isAllStores?: boolean;
}>();

const emit = defineEmits<{ "update:showFilters": [value: boolean] }>();

const {
  formattedDateRange,
  period,
  selectedStores,
  selectedStatus,
  selectPeriod,
  handleStoreChange,
  selectStatus,
  resetFilters,
  selectedSource,
  selectSource,
  handlerCalculationOrder,
  query,
} = props.filters;

watch(() => props.showFilters ? query.value : null, (filters) => {
  if (filters) handlerCalculationOrder();
});

// Период: календарь отдаёт даты, фильтр ждёт строки YYYY-MM-DD
const periodOpen = ref(false);
const onPeriod = (range: DateRange) => {
  if (!range.start || !range.end) return;
  selectPeriod(range);
  periodOpen.value = false;
};
</script>

<style scoped>
.field {
  display: grid;
  gap: 6px;
  font-size: var(--text-13);
  color: var(--muted-foreground);
}
.field__control {
  height: 44px;
  justify-content: flex-start;
  border-radius: 12px;
  color: var(--foreground);
  font-size: var(--text-sm);
  font-weight: 400;
}
</style>
