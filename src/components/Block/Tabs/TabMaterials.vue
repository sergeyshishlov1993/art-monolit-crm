<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import type { QTableColumn } from "quasar";
import TabTableSelector from "@/components/Block/Tabs/TabTableSelector/index.vue";
import TheModalWindow from "@/components/Block/Tabs/TabTableSelector/components/TheModalWindow.vue";
import { useWarehouse } from "@/stores/Warehouse";
import { useTableState } from "./composables/useTableState";
import type { TabRow } from "./composables/useTableState";
import type { OrderFormMaterial } from "@/stores/Orders";
import type { PreOrderFormItem } from "@/stores/PreOrders";
import type { PreOrderMaterial } from "@/types/api";

const emit = defineEmits<{
  addItem: [tableName: "rowsMaterials"];
  selectValue: [value: TabRow, tableName: "rowsMaterials"];
  updateInput: [tableName: "rowsMaterials", id: string, row: TabRow, fieldName: string];
  createCell: [tableName: "rowsMaterials", rows: TabRow[], id: string | undefined];
  remove: [tableName: "rowsMaterials", id: string];
  updateRows: [tableName: string, rows: TabRow[]];
}>();
// rows — материалы заказа (TableCreateOrder) или просчёта (TableCreatePreOrder); не обязательный, как и раньше — родители передают его всегда
// баг, рантайм не меняем: isCreated объявлен String, а родители передают boolean
const props = defineProps<{
  rows?: (OrderFormMaterial | PreOrderFormItem<PreOrderMaterial>)[];
  isCreated?: string;
}>();

const columns = ref<QTableColumn[]>([
  {
    name: "accountNumber",
    required: true,
    label: "Номер",
    align: "left",
    field: "accountNumber",
    sortable: true,
  },
  {
    name: "name",
    align: "left",
    label: "Название",
    field: "name",
    sortable: true,
  },
  {
    name: "price",
    align: "left",
    label: "Цена",
    field: "price",
    sortable: true,
  },
  {
    name: "quantity",
    align: "left",
    label: "Количество",
    field: "quantity",
    sortable: true,
  },
  { name: "delete", label: "Удалить", align: "left", field: "delete" },
]);

const data = ref<TabRow[]>([...props.rows!]);
// id строки для окна; до первого openWindol — 0
const idItems = ref<number | string | undefined>(0);
const pagination = ref({ sortBy: "desc", descending: false, rowsPerPage: 20 });
const selected = ref("Выбрать");
const showModal = ref(false);
const storeWarehouse = useWarehouse();
const totalPrice = ref(0);
const tableKey = ref<number | string>(0);

const history = ref<string[]>([]);

const formatTotalPrice = computed(() => {
  return totalPrice.value.toLocaleString("ru-RU");
});

const calcTotalPrice = () => {
  totalPrice.value = data.value.reduce((acc, row) => {
    // число и null тоже уходят в parseFloat, как и раньше
    const price = parseFloat(row.price as string) || 0;
    const quantity = parseFloat(row.quantity as string) || 1;
    return acc + price * quantity;
  }, 0);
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
  tableKey.value = JSON.stringify(data.value);
}

function addSelectedValue(val: TabRow) {
  const result = props.isCreated ? { ...val, isCalculation: true } : val;
  emit("selectValue", result, "rowsMaterials");
  data.value = props.rows!;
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

// @ts-expect-error -- баг, рантайм не меняем: useTableState не возвращает handleKeyDown, здесь undefined
const { saveState, handleKeyDown } = useTableState(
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
  window.addEventListener("keydown", handleKeyDown);
});
</script>

<template>
  <!-- @vue-expect-error баг, рантайм не меняем: isOpen в компоненте нет; idItems до первого openWindol — число 0, а id ждёт строку -->
  <TheModalWindow
    v-if="showModal"
    tab="rowsMaterials"
    :id="idItems"
    :class="{ showModal: isOpen }"
    @change-state-modal="changeStateModal"
    @create="createCell"
  />

  <div @click.stop="showModal = false">
    <!-- @vue-expect-error баг, рантайм не меняем: rowsMaterials в компоненте нет, addItem аргументов не принимает -->
    <q-btn
      flat
      no-caps
      color="primary"
      icon="add"
      label="Добавить строку"
      class="add-row"
      @click="addItem(rowsMaterials)"
    />

    <app-table
      :key="tableKey"
      :rows="data"
      :columns="columns"
      row-key="id"
      hide-bottom
      v-model:pagination="pagination"
    >
      <template v-slot:body-cell-accountNumber="props">
        <q-td :props="props">
          {{ props.pageIndex + 1 }}
        </q-td>
      </template>

      <template v-slot:body-cell-name="props">
        <q-td :props="props">
          <TabTableSelector
            :options="storeWarehouse.rows"
            v-model="props.row.name"
            :selected="props.row.name || selected"
            :accountNumber="data.length"
            tab="rowsMaterials"
            :id="props.row.id"
            @selectedValue="addSelectedValue"
            @showModal="openWindol"
          />
        </q-td>
      </template>

      <template v-slot:body-cell="props">
        <q-td :props="props">
          <!-- @vue-expect-error баг, рантайм не меняем: type="string" нет среди типов q-input -->
          <q-input
            v-model.number="props.row[props.col.name]"
            input-class="text-left"
            type="string"
            dense
            borderless
            @update:modelValue="
              emitValue(props.row, props.col.name, props.row.id)
            "
            @keypress="allowOnlyNumbers"
          ></q-input>
        </q-td>
      </template>

      <template v-slot:body-cell-quantity="props">
        <q-td :props="props">
          <q-input
            v-model.number="props.row.quantity"
            type="number"
            dense
            borderless
            @update:modelValue="changeQuantity(props.row)"
          />
        </q-td>
      </template>

      <template v-slot:body-cell-delete="props">
        <q-td :props="props" class="text-left">
          <q-btn
            flat
            round
            dense
            color="negative"
            icon="delete"
            @click="removeItem(props.row.id)"
          ></q-btn>
        </q-td>
      </template>
    </app-table>

    <div class="total">
      <span class="text-muted">Общая сумма</span>
      <strong>{{ formatTotalPrice }} ₴</strong>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.add-row {
  margin-bottom: 8px;
}

.total {
  display: flex;
  justify-content: flex-end;
  align-items: baseline;
  gap: 12px;
  margin-top: 12px;
  font-size: 15px;
}
</style>
