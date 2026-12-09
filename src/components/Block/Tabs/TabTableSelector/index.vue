<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import type { CSSProperties } from "vue";
import UiInput from "@/components/Ui/UiInput.vue";
import UiTextH5 from "@/components/Ui/UiTextH5.vue";
import UiTextH6 from "@/components/Ui/UiTextH6.vue";
import type { WarehouseRow } from "@/stores/Warehouse";
import type { TabRow } from "../composables/useTableState";

// Пункт группы работ (TabTypeWork)
type WorkItem = { name: string; price: string; parentTitle: string };
// options: строки склада (вкладка материалов), группы работ { title, items } (TabTypeWork) или услуги { name, price } (TabServices)
type SelectorOption = Partial<WarehouseRow> & { title?: string; items?: WorkItem[] };
// Приведения в шаблоне, рантайм не меняют:
// - (option as TabRow).title — у строк склада title нет, выводится пусто (баг, рантайм не меняем);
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

const warehouseOptions = computed(() => {
  // options не обязательный, как и раньше; price/earnings с бэка могут быть null — уходят в арифметику как есть
  return props.options!.map((el) => ({
    id: props.id,
    accountNumber: props.accountNumber,
    warehouseId: el.id,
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

const filteredOptions = computed(() => {
  return warehouseOptions.value.filter((el) =>
    el.name.toLowerCase().includes(search.value.toLowerCase())
  );
});
const handleInput = (event: Event) => {
  search.value = (event.target as HTMLInputElement).value; // событие input с <input> внутри UiInput
};

const handleSelect = (value: TabRow) => {
  // @ts-expect-error -- баг, рантайм не меняем: selected — computed только для чтения, запись не проходит (а name здесь unknown)
  selected.value = value.name;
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
  if (showOptions.value) {
    calculateDropdownPosition(event.currentTarget as Element); // обработчик висит на div.selector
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
  <div class="selector" @click.stop="toggleOptions">
    <div class="selected">
      <UiTextH5>{{ selected || "Выберите элемент" }}</UiTextH5>
    </div>

    <teleport to="body">
      <div
        v-if="showOptions"
        ref="dropdownRef"
        :class="$style.list"
        :style="dropdownStyles"
        @click.stop
      >
        <UiInput
          v-if="props.tab == 'rowsMaterials'"
          :class="$style.input"
          type="search"
          placeholder="Найти или выбрать"
          :value="search"
          @input="(event: Event) => handleInput(event)"
        />

        <q-btn
          label="Добавить"
          icon="add"
          unelevated
          no-caps
          color="primary"
         
          @click="openDialog"
          :class=" {'button-toggle': props.tab !== 'rowsMaterials'}"
        />

        <div v-if="props.tab == 'rowsMaterials'">
          <UiTextH5 class="li"
            v-for="option in filteredOptions"
            :key="option.name"
            @click="handleSelect(option)"
            :class="$style.options"
          >
            <span> {{ (option as TabRow).title }}</span>
            {{ option.name }}
          </UiTextH5>
        </div>

        <ul>
          <li v-for="group in typeWorkOptions" :key="group.title">
            <UiTextH6 class="title-list">{{ group.title }}</UiTextH6>
            <ul>
              <li
                v-for="item in group.items"
                :key="(item as unknown as PropertyKey)"
                :class="$style.options"
                @click="handleSelect(item)"
              >
                {{ item.name }}
              </li>
            </ul>
          </li>
        </ul>

        <div v-if="props.tab == 'rowsServices'">
          <UiTextH6
            v-for="option in serviceOptions"
            :key="(option.name as string)"
            @click="handleSelect(option)"
            :class="$style.options"
          >
            <span> {{ option.title }}</span>
            {{ option.name }}
          </UiTextH6>
        </div>
      </div>
    </teleport>
  </div>
</template>

<style lang="scss" scoped>
.selector {
  min-width: 160px;
  cursor: pointer;

  .selected h5 {
    font-weight: 500;

    &:hover {
      color: var(--gold);
    }
  }
}

.title-list {
  padding: 8px 8px 4px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.button-toggle {
  margin-top: 4px;
}
</style>

<style module>
.list {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35);
  max-height: 400px;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 8px;
  z-index: 1000;
}

.input {
  width: 100%;
  padding: 8px 10px;
  box-sizing: border-box;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface-2);
  color: var(--text);
  outline: none;
}

.input:focus {
  border-color: var(--gold);
}

.options {
  cursor: pointer !important;
  padding: 8px !important;
  border-radius: 8px;
  font-size: 14px !important;
  font-weight: 500 !important;
}

.options:hover {
  background: var(--gold-soft);
}
</style>
