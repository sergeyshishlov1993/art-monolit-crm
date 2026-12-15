<script setup lang="ts">
import { ref, computed, onMounted, reactive, watchEffect } from "vue";
import { round2, toMoney } from "@/utils/money";
import { Plus, Trash2 } from "@/lib/icons";
import type { TableColumn } from "@/types/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TableCell, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import IconButton from "@/components/base/IconButton.vue";
import { confirmDelete } from "@/services/confirm";
import TabTableSelector from "@/components/Block/Tabs/TabTableSelector/index.vue";
import TheModalWindow from "@/components/Block/Tabs/TabTableSelector/components/TheModalWindow.vue";
import { useTableState } from "./composables/useTableState";
import type { TabRow } from "./composables/useTableState";
import type { OrderFormWork } from "@/stores/Orders";
import type { PreOrderFormItem } from "@/stores/PreOrders";
import type { PreOrderWork } from "@/types/api";
import { dateLocale, tr } from "@/i18n";

// selectValue объявлен, но здесь не эмитится
const emit = defineEmits<{
  addItem: [tableName: "rowsWorks", item: TabRow];
  selectValue: [value: TabRow, tableName: "rowsWorks"];
  updateInput: [tableName: "rowsWorks", id: string, row: TabRow, fieldName: string];
  createCell: [tableName: "rowsWorks", rows: TabRow[], id: string | undefined];
  remove: [tableName: "rowsWorks", id: string];
  updateRows: [tableName: string, rows: TabRow[]];
}>();
// rows — работы заказа (TableCreateOrder) или просчёта (TableCreatePreOrder); не обязательный, как и раньше — родители передают его всегда
const props = defineProps<{
  rows?: (OrderFormWork | PreOrderFormItem<PreOrderWork>)[];
}>();

const pagination = ref({
  sortBy: "desc",
  descending: false,
  rowsPerPage: 20,
});

const parentsData = ref([...props.rows!]);

// строки работ + заголовки групп (header)
const data = ref<TabRow[]>([
  { id: crypto.randomUUID(), header: "На стелі" },
  { id: crypto.randomUUID(), header: "На плиті" },
  ...parentsData.value,
]);

const tableKey = ref<number | string>(0);
const showModal = ref(false);
// id строки для окна; до первого openWindol — 0
const idItems = ref<string | undefined>();

const sortedRows = computed(() => {
  const headers = data.value.filter((row) => row.header);
  const result = reactive<TabRow[]>([]);

  headers.forEach((header) => {
    const relatedRows = data.value.filter(
      (row) => row.parentTitle === header.header
    );
    if (relatedRows.length) result.push(header, ...relatedRows);
  });

  return result;
});

const groupCount = (title: string) => data.value.filter((row) => row.parentTitle === title).length;

// Группы — табами над таблицей: видны строки текущего таба, новая строка и список вариантов — тоже его
const groups = ["На стелі", "На плиті"];
const activeGroup = ref(groups[0]);
const visibleRows = computed(() => data.value.filter((row) => !row.header && row.parentTitle === activeGroup.value));

const selected = ref("Выбрать");
const columns = ref<TableColumn[]>([
  {
    name: "name",
    align: "left",
    label: tr("Название"),
    field: "name",
  },
  {
    name: "price",
    align: "left",
    label: tr("Цена"),
    field: "price",
  },

  {
    name: "delete",
    label: tr("Удалить"),
    align: "left",
    field: "delete",
  },
]);
const options = [
  {
    title: "На стелі",
    items: [
      { name: "Портрет", price: "0", parentTitle: "На стелі" },
      { name: "Портрет(Напіврост)", price: "0", parentTitle: "На стелі" },
      { name: "Портрет(Рост)", price: "0", parentTitle: "На стелі" },
      { name: "Фотоскло", price: "0", parentTitle: "На стелі" },
      { name: "Кераміка", price: "0", parentTitle: "На стелі" },
      { name: "Вірші", price: "0", parentTitle: "На стелі" },
      { name: "Малюнок", price: "0", parentTitle: "На стелі" },
      { name: "Реверс", price: "0", parentTitle: "На стелі" },
    ],
  },

  {
    title: "На плиті",
    items: [
      { name: "Вірші", price: "0", parentTitle: "На плиті" },
      { name: "Малюнок", price: "0", parentTitle: "На плиті" },
      { name: "Малюнок(Квіти)", price: "0", parentTitle: "На плиті" },
    ],
  },
];
const history = ref<string[]>([]);

const totalPrice = ref(0);
const formatTotalPrice = computed(() => {
  return totalPrice.value.toLocaleString(dateLocale);
});

function addItem() {
  const newItem = reactive({
    id: crypto.randomUUID(),
    accountNumber: data.value.length + 1,
    name: "Выбрать",
    price: 0,
    parentTitle: activeGroup.value,
  });
  data.value.push(newItem);

  emit("addItem", "rowsWorks", newItem);

  saveState();

  tableKey.value = JSON.stringify(sortedRows.value);
}

function addSelectedValue(val: TabRow) {
  selected.value = val.name as string; // у выбранного пункта работ name — строка
  const idx = data.value.findIndex((el) => el.id === val.id);
  if (idx !== -1) {
    Object.assign(data.value[idx], reactive({ ...val }));
  } else {
    data.value.push(reactive({ ...val }));
  }

  tableKey.value = JSON.stringify(sortedRows.value);

  calcTotalPrice();
}
function allowOnlyNumbers(event: KeyboardEvent) {
  const charCode = event.which ? event.which : event.keyCode;

  if (
    charCode !== 8 &&
    charCode !== 9 &&
    charCode !== 13 &&
    (charCode < 48 || charCode > 57)
  ) {
    event.preventDefault();
  }
}
function emitValue(row: TabRow, fieldName: string, id: string) {
  emit("updateInput", "rowsWorks", id, row, fieldName);
  saveState();
  calcTotalPrice();
}

function removeItem(id: string) {
  const idx = data.value.findIndex((el) => el.id === id);

  if (idx !== -1) {
    data.value.splice(idx, 1);
  }
  emit("remove", "rowsWorks", id);
  saveState();
  tableKey.value = JSON.stringify(sortedRows.value);
  calcTotalPrice();
}

// val — поля TheModalWindow (событие create)
function createCell(val: TabRow, state: boolean, id: string | undefined) {
  const idx = data.value.findIndex((el) => el.id === id);
  data.value[idx] = { ...val, id: id };

  showModal.value = state;

  const validData = data.value.filter((el) => !el.header);

  emit("createCell", "rowsWorks", validData, id);
  saveState();
  calcTotalPrice();
  tableKey.value = JSON.stringify(sortedRows.value);
}

const calcTotalPrice = () => {
  // Как итог заказа: цена до копеек, «1 000,50» = 1000.5
  totalPrice.value = round2(data.value.reduce((sum, row) => sum + toMoney(row.price as string), 0));
};

const openWindol = (val: boolean, id: string | undefined) => {
  idItems.value = id;
  showModal.value = val;
};

const changeStateModal = (val: boolean) => {
  showModal.value = val;
};

watchEffect(() => {
  if (showModal.value) {
    document.body.style.overflow = "hidden";
  } else {
    document.body.style.overflow = "";
  }
});

// Ctrl+Z (undo) слушает сам useTableState
const { saveState } = useTableState(
  history,
  data,
  "rowsWorks",
  calcTotalPrice,
  emit
);

onMounted(() => {
  calcTotalPrice();
});
</script>

<template>
  <TheModalWindow
    v-if="showModal"
    tab="typeWork"
    :id="idItems"
    @change-state-modal="changeStateModal"
    @create="createCell"
  />

  <div class="flex flex-col gap-3">
    <div class="flex">
      <Tabs v-model="activeGroup">
        <TabsList>
          <TabsTrigger v-for="group in groups" :key="group" :value="group" class="px-3.5">
            {{ group }}
            <span class="text-muted-foreground text-xs tabular-nums">{{ groupCount(group) }}</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>

    <!-- смена таба: таблица группы плавно проявляется -->
    <transition name="tab">
      <div :key="activeGroup">
        <app-table
          :key="tableKey"
          :rows="visibleRows"
          :columns="columns"
          row-key="id"
          hide-bottom
          v-model:pagination="pagination"
        >
          <template #no-data>
            {{ $t("Работ пока нет") }}
            <Button variant="outline" @click.stop="addItem"><Plus />{{ $t("Добавить строку") }}</Button>
          </template>

          <template #body="{ row }">
            <TableRow>
              <TableCell>
                <TabTableSelector
                  :options="options.filter((group) => group.title === activeGroup)"
                  v-model="row.name"
                  :selected="row.name || selected"
                  :accountNumber="data.length"
                  tab="typeWork"
                  :id="row.id"
                  @selectedValue="addSelectedValue"
                  @showModal="openWindol"
                />
              </TableCell>
              <TableCell>
                <Input
                  v-model.number="row.price"
                  v-numeric
                  class="cell-input min-w-24"
                  :aria-label="$t('Цена')"
                  @keypress="allowOnlyNumbers"
                  @update:model-value="emitValue(row, 'price', row.id)"
                />
              </TableCell>
              <TableCell>
                <IconButton :icon="Trash2" :label="$t('Удалить')" danger @click="confirmDelete($t('Удалить строку?'), () => removeItem(row.id))" />
              </TableCell>
            </TableRow>
          </template>
        </app-table>
      </div>
    </transition>

    <!-- У пустой таблицы кнопка в заглушке -->
    <Button v-if="visibleRows.length" variant="outline" class="self-center" @click="addItem"><Plus />{{ $t("Добавить строку") }}</Button>

    <div class="flex items-baseline justify-end gap-3 border-t pt-4">
      <span class="text-muted-foreground">{{ $t("Общая сумма") }}</span>
      <strong class="text-success text-xl font-semibold tabular-nums">{{ formatTotalPrice }} ₴</strong>
    </div>
  </div>
</template>
