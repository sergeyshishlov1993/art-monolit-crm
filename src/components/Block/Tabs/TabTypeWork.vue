<script setup lang="ts">
import { ref, computed, onMounted, reactive, watchEffect } from "vue";
import type { QTableColumn } from "quasar";
import TabTableSelector from "@/components/Block/Tabs/TabTableSelector/index.vue";
import TheModalWindow from "@/components/Block/Tabs/TabTableSelector/components/TheModalWindow.vue";
import { useTableState } from "./composables/useTableState";
import type { TabRow } from "./composables/useTableState";
import type { OrderFormWork } from "@/stores/Orders";
import type { PreOrderFormItem } from "@/stores/PreOrders";
import type { PreOrderWork } from "@/types/api";

// selectValue объявлен, но здесь не эмитится; fieldName в updateInput — значение цены (см. шаблон)
const emit = defineEmits<{
  addItem: [tableName: "rowsWorks", item: TabRow];
  selectValue: [value: TabRow, tableName: "rowsWorks"];
  updateInput: [tableName: "rowsWorks", id: string, row: TabRow, fieldName: unknown];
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
const idItems = ref<number | string | undefined>(0);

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

const selected = ref("Выбрать");
const columns = ref<QTableColumn[]>([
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
  return totalPrice.value.toLocaleString("ru-RU");
});

function addItem() {
  const newItem = reactive({
    id: crypto.randomUUID(),
    accountNumber: data.value.length + 1,
    name: "Выбрать",
    price: 0,
    parentTitle: "На плиті",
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
function emitValue(row: TabRow, fieldName: unknown, id: string) {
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
  totalPrice.value = data.value.reduce((sum, row) => {
    const price = parseFloat(row.price as string) || 0; // число и null тоже уходят в parseFloat, как и раньше
    return sum + price;
  }, 0);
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

// @ts-expect-error -- баг, рантайм не меняем: useTableState не возвращает handleKeyDown, здесь undefined
const { saveState, handleKeyDown } = useTableState(
  history,
  data,
  "rowsWorks",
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
    tab="typeWork"
    :id="idItems"
    :class="{ showModal: isOpen }"
    @change-state-modal="changeStateModal"
    @create="createCell"
  />

  <div>
    <!-- @vue-expect-error баг, рантайм не меняем: rowsWorks в компоненте нет, addItem аргументов не принимает -->
    <q-btn
      flat
      no-caps
      color="primary"
      icon="add"
      label="Добавить строку"
      class="add-row"
      @click="addItem(rowsWorks)"
    />

    <app-table
      :key="tableKey"
      :rows="sortedRows"
      :columns="columns"
      row-key="id"
      hide-bottom
      v-model:pagination="pagination"
    >
      <template v-slot:body="props">
        <q-tr v-if="props.row.header" class="group-row">
          <q-td :colspan="columns.length">
            {{ props.row.header }}
            <span class="group-row__count">{{ groupCount(props.row.header) }}</span>
          </q-td>
        </q-tr>

        <q-tr v-else>
          <q-td>
            <TabTableSelector
              :options="options"
              v-model="props.row.name"
              :selected="props.row.name || selected"
              :accountNumber="data.length"
              tab="typeWork"
              :id="props.row.id"
              @selectedValue="addSelectedValue"
              @showModal="openWindol"
            />
          </q-td>

          <q-td>
            <!-- @vue-expect-error баг, рантайм не меняем: type="string" нет среди типов q-input -->
            <q-input
              v-model.number="props.row.price"
              input-class="text-left"
              type="string"
              dense
              borderless
              @keypress="allowOnlyNumbers"
              @update:modelValue="
                emitValue(props.row, props.row.price, props.row.id)
              "
            />
          </q-td>
          <q-td>
            <q-btn
              flat
              round
              dense
              color="negative"
              icon="delete"
              @click="removeItem(props.row.id)"
            ></q-btn>
          </q-td>
        </q-tr>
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
