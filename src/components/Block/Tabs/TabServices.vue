<script setup lang="ts">
import { ref, computed, onMounted, watchEffect } from "vue";
import type { QTableColumn } from "quasar";
import TabTableSelector from "@/components/Block/Tabs/TabTableSelector/index.vue";
import TheModalWindow from "@/components/Block/Tabs/TabTableSelector/components/TheModalWindow.vue";
import { useTableState } from "./composables/useTableState";
import type { TabRow } from "./composables/useTableState";
import type { OrderFormService } from "@/stores/Orders";
import type { PreOrderFormItem } from "@/stores/PreOrders";
import type { PreOrderService } from "@/types/api";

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

const columns = ref<QTableColumn[]>([
  {
    name: "accountNumber",
    required: true,
    label: "Номер",
    align: "left",
    field: "accountNumber",
  },
  {
    name: "name",
    align: "left",
    label: "Название",
    field: "name",
  },
  {
    name: "price",
    align: "left",
    label: "Цена",
    field: "price",
  },

  {
    name: "delete",
    label: "Удалить",
    align: "left",
    field: "delete",
  },
]);
const data = ref<TabRow[]>([...props.rows!]);
// id строки для окна; до первого openWindol — 0
const idItems = ref<number | string | undefined>(0);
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
  return totalPrice.value.toLocaleString("ru-RU");
});

const calcTotalPrice = () => {
  totalPrice.value = data.value.reduce((sum, row) => {
    const price = parseFloat(row.price as string) || 0; // число и null тоже уходят в parseFloat, как и раньше
    return sum + price;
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

// @ts-expect-error -- баг, рантайм не меняем: useTableState не возвращает handleKeyDown, здесь undefined
const { saveState, handleKeyDown } = useTableState(
  history,
  data,
  "rowsServices",
  calcTotalPrice,
  emit
);
onMounted(() => {
  calcTotalPrice();
  window.addEventListener("keydown", handleKeyDown);
});
</script>

<template>
  <!-- @vue-expect-error баг, рантайм не меняем: isOpen в компоненте нет; idItems до первого openWindol — число 0, а id ждёт строку -->
  <TheModalWindow
    v-if="showModal"
    tab="rowsServices"
    :id="idItems"
    :class="{ showModal: isOpen }"
    @change-state-modal="changeStateModal"
    @create="createCell"
  />

  <div>
    <!-- @vue-expect-error баг, рантайм не меняем: rowsServices в компоненте нет, addItem аргументов не принимает -->
    <q-btn
      flat
      no-caps
      color="primary"
      icon="add"
      label="Добавить строку"
      class="add-row"
      @click="addItem(rowsServices)"
    />

    <app-table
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

      <template v-slot:body-cell-name="props">
        <q-td :props="props">
          <TabTableSelector
            :options="options"
            v-model="props.row.name"
            :selected="props.row.name || selected"
            :accountNumber="data.length"
            tab="rowsServices"
            :id="props.row.id"
            @selectedValue="addSelectedValue"
            @showModal="openWindol"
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
