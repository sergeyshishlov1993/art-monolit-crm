<script setup lang="ts">
import { ref, computed, onMounted, watchEffect } from "vue";
import { round2, toMoney } from "@/utils/money";
import { Plus, Trash2 } from "@/lib/icons";
import type { TableColumn } from "@/types/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import IconButton from "@/components/base/IconButton.vue";
import { confirmDelete } from "@/services/confirm";
import TabTableSelector from "@/components/Block/Tabs/TabTableSelector/index.vue";
import TheModalWindow from "@/components/Block/Tabs/TabTableSelector/components/TheModalWindow.vue";
import { useTableState } from "./composables/useTableState";
import type { TabRow } from "./composables/useTableState";
import type { OrderFormService } from "@/stores/Orders";
import type { PreOrderFormItem } from "@/stores/PreOrders";
import type { PreOrderService } from "@/types/api";
import { dateLocale, tr } from "@/i18n";

const emit = defineEmits<{
  addItem: [tableName: "rowsServices"];
  selectValue: [value: TabRow, tableName: "rowsServices"];
  updateInput: [tableName: "rowsServices", id: string, row: TabRow, fieldName: string];
  createCell: [tableName: "rowsServices", rows: TabRow[], id: string | undefined];
  remove: [tableName: "rowsServices", id: string];
  updateRows: [tableName: string, rows: TabRow[]];
}>();
// rows — услуги заказа (TableCreateOrder) или просчёта (TableCreatePreOrder); не обязательный, как и раньше — родители передают его всегда
const props = defineProps<{
  rows?: (OrderFormService | PreOrderFormItem<PreOrderService>)[];
}>();

const columns = ref<TableColumn[]>([
  {
    name: "accountNumber",
    required: true,
    label: tr("Номер"),
    align: "left",
    field: "accountNumber",
  },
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
const data = ref<TabRow[]>([...props.rows!]);
// id строки для окна; до первого openWindol — 0
const idItems = ref<string | undefined>();
const history = ref<string[]>([]);

const options = [
  { name: "Доставка", price: "0" },
  { name: "Монтаж", price: "0" },
  { name: "Демонтаж", price: "0" },
  { name: "Демонтаж(Інще)", price: "0" },
  { name: "Бетонування(1,5 Х 2,20 Х 0,15)", price: "0" },
  { name: "Бетонування(2,20 Х 2,20 Х 0,15)", price: "0" },
];
const pagination = ref({
  sortBy: "desc",
  descending: false,
  rowsPerPage: 20,
});
const selected = ref("Выбрать");
const showModal = ref(false);
const totalPrice = ref(0);

const formatTotalPrice = computed(() => {
  return totalPrice.value.toLocaleString(dateLocale);
});

const calcTotalPrice = () => {
  // Как итог заказа: цена до копеек, «1 000,50» = 1000.5
  totalPrice.value = round2(data.value.reduce((sum, row) => sum + toMoney(row.price as string), 0));
};
const changeStateModal = (val: boolean) => {
  showModal.value = val;
};
const openWindol = (val: boolean, id: string | undefined) => {
  idItems.value = id;
  showModal.value = val;
};

function addItem() {
  emit("addItem", "rowsServices");

  data.value = props.rows!;
  saveState();
}
function addSelectedValue(val: TabRow) {
  emit("selectValue", val, "rowsServices");

  calcTotalPrice();
  data.value = props.rows!;
  saveState();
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
// val — поля TheModalWindow (событие create)
function createCell(val: TabRow, state: boolean, id: string | undefined) {
  const idx = data.value.findIndex((el) => el.id === id);
  data.value[idx] = { ...val, id: id };

  showModal.value = state;

  data.value = props.rows!;

  emit("createCell", "rowsServices", data.value, id);
  calcTotalPrice();
  saveState();
}
function emitValue(row: TabRow, fieldName: string, id: string) {
  emit("updateInput", "rowsServices", id, row, fieldName);

  calcTotalPrice();
  data.value = props.rows!;
  saveState();
}
function removeItem(id: string) {
  saveState();
  const idx = data.value.findIndex((el) => el.id === id);

  if (idx !== -1) {
    data.value.splice(idx, 1);
  }
  emit("remove", "rowsServices", id);

  calcTotalPrice();
  data.value = props.rows!;
}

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
  "rowsServices",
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
    tab="rowsServices"
    :id="idItems"
    @change-state-modal="changeStateModal"
    @create="createCell"
  />

  <div class="flex flex-col gap-3">
    <app-table
      :rows="data"
      :columns="columns"
      row-key="id"
      hide-bottom
      v-model:pagination="pagination"
    >
      <template #no-data>
        {{ $t("Услуг пока нет") }}
        <Button variant="outline" @click.stop="addItem"><Plus />{{ $t("Добавить строку") }}</Button>
      </template>

      <template #body-cell-accountNumber="{ pageIndex }">{{ pageIndex + 1 }}</template>

      <template #body-cell="{ row, col }">
        <Input
          v-model.number="row[col.name]"
          v-numeric
          class="cell-input min-w-24"
          :aria-label="col.label"
          @update:model-value="emitValue(row, col.name, row.id)"
          @keypress="allowOnlyNumbers"
        />
      </template>

      <template #body-cell-name="{ row }">
        <TabTableSelector
          :options="options"
          v-model="row.name"
          :selected="row.name || selected"
          :accountNumber="data.length"
          tab="rowsServices"
          :id="row.id"
          @selectedValue="addSelectedValue"
          @showModal="openWindol"
        />
      </template>

      <template #body-cell-delete="{ row }">
        <IconButton :icon="Trash2" :label="$t('Удалить')" danger @click="confirmDelete($t('Удалить строку?'), () => removeItem(row.id))" />
      </template>
    </app-table>

    <!-- У пустой таблицы кнопка в заглушке -->
    <Button v-if="data.length" variant="outline" class="self-center" @click="addItem"><Plus />{{ $t("Добавить строку") }}</Button>

    <div class="flex items-baseline justify-end gap-3 border-t pt-4">
      <span class="text-muted-foreground">{{ $t("Общая сумма") }}</span>
      <strong class="text-success text-xl font-semibold tabular-nums">{{ formatTotalPrice }} ₴</strong>
    </div>
  </div>
</template>
