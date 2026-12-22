<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import type { CSSProperties } from "vue";
import { ChevronDown, Plus, Search } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { WarehouseRow } from "@/stores/Warehouse";
import type { TabRow } from "../composables/useTableState";

// Пункт группы работ (TabTypeWork)
type WorkItem = { name: string; price: string; parentTitle: string };
// options: строки склада (вкладка материалов), группы работ { title, items } (TabTypeWork) или услуги { name, price } (TabServices)
type SelectorOption = Partial<WarehouseRow> & { title?: string; items?: WorkItem[] };
// Приведения в шаблоне, рантайм не меняют:
// - :key="item" — ключом служит сам объект пункта, а тип key у Vue — PropertyKey;
// - option.name as string — у услуг name всегда строка.

const props = defineProps<{
  id?: string;
  options?: SelectorOption[];
  selected?: string;
  accountNumber?: number;
  tab?: string;
  openWindol?: boolean;
}>();

const emit = defineEmits<{
  selectedValue: [value: TabRow];
  create: [];
  showModal: [value: boolean, id: string | undefined];
}>();
const showDialog = ref(false);
const dropdownRef = ref<HTMLDivElement | null>(null);

function openDialog() {
  showDialog.value = true;
  emit("showModal", showDialog.value, props.id);
  showOptions.value = false;
}

const selected = computed(() => props.selected);
const search = ref("");
const showOptions = ref(false);
const dropdownStyles = ref<CSSProperties>({});
const inDialog = ref(false); // в окне строки список раскрывается под полем: поверх окна по нему нельзя нажать

const warehouseOptions = computed(() => {
  // options не обязательный, как и раньше; price/earnings с бэка могут быть null — уходят в арифметику как есть
  return props.options!.map((el) => ({
    id: props.id,
    accountNumber: props.accountNumber,
    warehouseId: el.id,
    length: el.length,
    width: el.width,
    thickness: el.thickness,
    name: `${el.name} (${el.length}X${el.width}X${el.thickness})`,
    quantity: 1,
    isCreatedMenedger: false,
    price: Math.ceil(+el.price! + (+el.price! * el.earnings!) / 100),
    value: `(${el.length}X${el.width}X${el.thickness})`,
  }));
});

const typeWorkOptions = computed(() => {
  return (props.options || []).map((el) => ({
    ...el,
    items: (el.items || []).map((item) => ({
      ...item,
      id: props.id,

      accountNumber: props.accountNumber,
    })),
  }));
});

const serviceOptions = computed(() => {
  return (props.options || []).map((el) => ({
    ...el,
    id: props.id,

    accountNumber: props.accountNumber,
  }));
});

// Остаток на складе — только для показа в списке, в строку заказа не уходит
const stockById = computed(() => new Map((props.options || []).map((el) => [el.id, el.quantity ?? 0])));
const LOW_STOCK = 3; // меньше — подсвечиваем

const filteredOptions = computed(() => {
  return warehouseOptions.value.filter((el) =>
    el.name.toLowerCase().includes(search.value.toLowerCase())
  );
});
const handleSelect = (value: TabRow) => {
  showOptions.value = false;
  search.value = "";

  emit("selectedValue", value);
};

const calculateDropdownPosition = (element: Element) => {
  const rect = element.getBoundingClientRect();
  dropdownStyles.value = {
    position: "absolute",
    top: `${rect.bottom + window.scrollY}px`,
    left: `${rect.left + window.scrollX}px`,
    width: `240px`,
    height: '300px',
    zIndex: 1000,
  };
};

const toggleOptions = (event: MouseEvent) => {
  showOptions.value = !showOptions.value;
  const element = event.currentTarget as Element;
  inDialog.value = !!element.closest("[role=dialog]");
  if (inDialog.value) dropdownStyles.value = {};
  else if (showOptions.value) {
    calculateDropdownPosition(element); // обработчик висит на div.selector
  }
};


const handleClickOutside = (event: MouseEvent) => {
  if (showOptions.value && dropdownRef.value && !dropdownRef.value.contains(event.target as Node)) {
    showOptions.value = false;
  }
};

onMounted(() => {
  document.addEventListener("click", handleClickOutside);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", handleClickOutside);
});
</script>

<template>
  <div
    class="cell-select hover:bg-secondary flex min-w-40 cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 font-medium transition-colors"
    :class="inDialog && 'flex-wrap'"
    @click.stop="toggleOptions"
  >
    <span :class="inDialog ? 'min-w-0 flex-1 break-words' : 'truncate'">{{ $td(selected) || $t("Выберите элемент") }}</span>
    <ChevronDown class="text-muted-foreground size-4 shrink-0" />

    <teleport to="body" :disabled="inDialog">
      <div
        v-if="showOptions"
        ref="dropdownRef"
        class="bg-popover text-popover-foreground animate-in fade-in-0 zoom-in-95 slide-in-from-top-1 flex max-h-[400px] duration-150 flex-col gap-2 overflow-x-hidden overflow-y-auto rounded-xl border p-2 shadow-2xl"
        :class="inDialog && 'mb-1 max-h-[40dvh] w-full'"
        :style="dropdownStyles"
        @click.stop
      >
        <div v-if="props.tab == 'rowsMaterials'" class="relative">
          <Search class="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input v-model="search" type="search" class="h-9 pl-8" :placeholder="$t('Найти или выбрать')" :aria-label="$t('Найти материал')" />
        </div>

        <Button size="sm" :class="{ 'mt-1': props.tab !== 'rowsMaterials' }" @click="openDialog"><Plus />{{ $t("Добавить") }}</Button>

        <div v-if="props.tab == 'rowsMaterials'">
          <div
            v-for="option in filteredOptions"
            :key="option.warehouseId"
            class="hover:bg-accent flex cursor-pointer items-center justify-between gap-3 rounded-lg p-2 text-sm font-medium"
            @click="handleSelect(option)"
          >
            <span>{{ option.name }}</span>
            <span
              class="shrink-0 text-xs tabular-nums"
              :class="(stockById.get(option.warehouseId) ?? 0) < LOW_STOCK ? 'text-destructive font-semibold' : 'text-muted-foreground'"
              >{{ stockById.get(option.warehouseId) ?? 0 }} {{ $t("шт") }}</span
            >
          </div>
        </div>

        <ul v-if="props.tab == 'typeWork'">
          <li v-for="group in typeWorkOptions" :key="group.title">
            <div v-if="typeWorkOptions.length > 1" class="text-muted-foreground px-2 pt-2 pb-1 text-xs font-semibold tracking-wide uppercase">
              {{ group.title }}
            </div>
            <ul>
              <li
                v-for="item in group.items"
                :key="(item as unknown as PropertyKey)"
                class="hover:bg-accent cursor-pointer rounded-lg p-2 text-sm font-medium"
                @click="handleSelect(item)"
              >
                {{ item.name }}
              </li>
            </ul>
          </li>
        </ul>

        <div v-if="props.tab == 'rowsServices'">
          <div
            v-for="option in serviceOptions"
            :key="(option.name as string)"
            class="hover:bg-accent cursor-pointer rounded-lg p-2 text-sm font-medium"
            @click="handleSelect(option)"
          >
            {{ option.name }}
          </div>
        </div>
      </div>
    </teleport>
  </div>
</template>
