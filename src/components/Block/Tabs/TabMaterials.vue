<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { Plus, Trash2 } from "@/lib/icons";
import type { TableColumn } from "@/types/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import IconButton from "@/components/base/IconButton.vue";
import type { RowCard } from "@/components/base/AppTable.vue";
import { confirmDelete } from "@/services/confirm";
import TabTableSelector from "@/components/Block/Tabs/TabTableSelector/index.vue";
import TheModalWindow from "@/components/Block/Tabs/TabTableSelector/components/TheModalWindow.vue";
import { useWarehouse } from "@/stores/Warehouse";
import { useTableState } from "./composables/useTableState";
import type { TabRow } from "./composables/useTableState";
import type { OrderFormMaterial } from "@/stores/Orders";
import type { PreOrderFormItem } from "@/stores/PreOrders";
import type { PreOrderMaterial } from "@/types/api";
import { formatUAH, quantity, round2, toMoney } from "@/utils/money";
import { dateLocale, tr, trData } from "@/i18n";

const emit = defineEmits<{
  addItem: [tableName: "rowsMaterials"];
  selectValue: [value: TabRow, tableName: "rowsMaterials"];
  updateInput: [tableName: "rowsMaterials", id: string, row: TabRow, fieldName: string];
  createCell: [tableName: "rowsMaterials", rows: TabRow[], id: string | undefined];
  remove: [tableName: "rowsMaterials", id: string];
  updateRows: [tableName: string, rows: TabRow[]];
}>();
// rows — материалы заказа (TableCreateOrder) или просчёта (TableCreatePreOrder); не обязательный, как и раньше — родители передают его всегда
const props = defineProps<{
  rows?: (OrderFormMaterial | PreOrderFormItem<PreOrderMaterial>)[];
  isCreated?: boolean;
}>();

const columns = ref<TableColumn[]>([
  {
    name: "accountNumber",
    required: true,
    label: tr("Номер"),
    align: "left",
    field: "accountNumber",
    sortable: true,
  },
  {
    name: "name",
    align: "left",
    label: tr("Название"),
    field: "name",
    sortable: true,
  },
  {
    name: "price",
    align: "left",
    label: tr("Цена"),
    field: "price",
    sortable: true,
  },
  {
    name: "quantity",
    align: "left",
    label: tr("Количество"),
    field: "quantity",
    sortable: true,
  },
  { name: "delete", label: tr("Удалить"), align: "left", field: "delete" },
]);

const data = ref<TabRow[]>([...props.rows!]);
// id строки для окна; до первого openWindol — 0
const idItems = ref<string | undefined>();
const pagination = ref({ sortBy: "desc", descending: false, rowsPerPage: 0 });
const selected = ref("Выбрать");
const showModal = ref(false);
const storeWarehouse = useWarehouse();
const totalPrice = ref(0);

const history = ref<string[]>([]);

const formatTotalPrice = computed(() => {
  return totalPrice.value.toLocaleString(dateLocale);
});

const calcTotalPrice = () => {
  totalPrice.value = round2(data.value
    .filter((row) => row.name !== "Выбрать" || row.warehouseId || row.isCreatedMenedger)
    .reduce((acc, row) => acc + toMoney(row.price as string) * Math.max(0, quantity(row.quantity as string)), 0));
};

const changeStateModal = (val: boolean) => {
  showModal.value = val;
};

const openWindol = (val: boolean, id: string | undefined) => {
  idItems.value = id;
  showModal.value = val;
};

function addItem() {
  saveState();
  emit("addItem", "rowsMaterials");
  data.value = props.rows!;
  opened.value = data.value.at(-1)!.id as string;
}

function addSelectedValue(val: TabRow) {
  const result = props.isCreated ? { ...val, isCalculation: true } : val;
  emit("selectValue", result, "rowsMaterials");
  data.value = props.rows!;
  calcTotalPrice();
}

function changeQuantity(val: TabRow) {
  saveState();
  const result = props.isCreated ? { ...val, isCalculation: true } : val;
  emit("selectValue", result, "rowsMaterials");
  calcTotalPrice();
  data.value = props.rows!;
}

// val — поля TheModalWindow (событие create)
function createCell(val: TabRow, state: boolean, id: string | undefined) {
  saveState();
  const idx = data.value.findIndex((el) => el.id === id);
  const customMaterial = {
    ...val,
    id: id,
    isCustom: val.isCreatedMenedger || false,
    warehouseId: val.isCreatedMenedger ? null : val.warehouseId
  };

  data.value[idx] = customMaterial;
  showModal.value = state;

  emit("createCell", "rowsMaterials", data.value, id);
  calcTotalPrice();
}

function emitValue(row: TabRow, fieldName: string, id: string) {
  saveState();
  emit("updateInput", "rowsMaterials", id, row, fieldName);
  calcTotalPrice();
  data.value = props.rows!;
}

function removeItem(id: string) {
  saveState();
  const idx = data.value.findIndex((el) => el.id === id);
  if (idx !== -1) {
    data.value.splice(idx, 1);
  }
  emit("remove", "rowsMaterials", id);
  calcTotalPrice();
}

// Ctrl+Z (undo) слушает сам useTableState
const { saveState } = useTableState(
  history,
  data,
  "rowsMaterials",
  calcTotalPrice,
  emit
);
onMounted(() => {
  // Остатки склада для выбора материала грузим здесь, а не при старте приложения (там 403 у кого нет прав).
  if (!storeWarehouse.rows.length) storeWarehouse.getWarehouseData();
  calcTotalPrice();
});

// Окно строки на телефоне: id открытой строки
const opened = ref<string | null>(null);
const card = (row: TabRow): RowCard => ({
  title: row.name && row.name !== "Выбрать" ? trData(row.name as string) : tr("Новая позиция"),
  text: `${quantity(row.quantity as string)} ${tr("шт")}`,
  note: formatUAH(toMoney(row.price as string)),
});
const askRemove = (row: TabRow) => confirmDelete(tr("Удалить строку?"), () => removeItem(row.id as string));
</script>

<template>
  <TheModalWindow
    v-if="showModal"
    tab="rowsMaterials"
    :id="idItems"
    @change-state-modal="changeStateModal"
    @create="createCell"
  />

  <div class="flex flex-col gap-3" @click.stop="showModal = false">
    <app-table
      :rows="data"
      :columns="columns"
      row-key="id"
      hide-bottom
      v-model:pagination="pagination"
      :card="card"
      v-model:opened="opened"
      @open="opened = $event.id"
      @remove="askRemove"
    >
      <template #no-data>
        {{ $t("Материалов пока нет") }}
        <Button variant="outline" @click.stop="addItem"><Plus />{{ $t("Добавить строку") }}</Button>
      </template>

      <template #body-cell-accountNumber="{ rowIndex }">{{ rowIndex + 1 }}</template>

      <template #body-cell-name="{ row }">
        <TabTableSelector
          :options="storeWarehouse.rows"
          v-model="row.name"
          :selected="row.name || selected"
          :accountNumber="data.length"
          tab="rowsMaterials"
          :id="row.id"
          @selectedValue="addSelectedValue"
          @showModal="openWindol"
        />
      </template>

      <template #body-cell="{ row, col }">
        <Input
          v-model.number="row[col.name]"
          v-numeric
          inputmode="decimal"
          class="cell-input min-w-24"
          :aria-label="col.label"
          @update:model-value="emitValue(row, col.name, row.id)"
        />
      </template>

      <template #body-cell-quantity="{ row, col }">
        <Input
          v-model.number="row.quantity"
          v-numeric
          type="number"
          class="cell-input w-24"
          :aria-label="col.label"
          @update:model-value="changeQuantity(row)"
        />
      </template>

      <template #body-cell-delete="{ row }">
        <IconButton :icon="Trash2" :label="$t('Удалить')" danger @click="askRemove(row)" />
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
