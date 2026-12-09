<script setup>
import { ref, computed, onMounted, reactive, watchEffect } from "vue";
import TabTableSelector from "@/components/Block/Tabs/TabTableSelector/index.vue";
import TheModalWindow from "@/components/Block/Tabs/TabTableSelector/components/TheModalWindow.vue";
import { useTableState } from "./composables/useTableState";

const emit = defineEmits([
  "addItem",
  "selectValue",
  "updateInput",
  "createCell",
  "remove",
  "updateRows",
]);
const props = defineProps({
  rows: Array,
});

const pagination = ref({
  sortBy: "desc",
  descending: false,
  rowsPerPage: 20,
});

const parentsData = ref([...props.rows]);

const data = ref([
  { id: crypto.randomUUID(), header: "На стелі" },
  { id: crypto.randomUUID(), header: "На плиті" },
  ...parentsData.value,
]);

const tableKey = ref(0);
const showModal = ref(false);
const idItems = ref(0);

const sortedRows = computed(() => {
  const headers = data.value.filter((row) => row.header);
  const result = reactive([]);

  headers.forEach((header) => {
    const relatedRows = data.value.filter(
      (row) => row.parentTitle === header.header
    );
    if (relatedRows.length) result.push(header, ...relatedRows);
  });

  return result;
});

const groupCount = (title) => data.value.filter((row) => row.parentTitle === title).length;

const selected = ref("Выбрать");
const columns = ref([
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
const history = ref([]);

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

function addSelectedValue(val) {
  selected.value = val.name;
  const idx = data.value.findIndex((el) => el.id === val.id);
  if (idx !== -1) {
    Object.assign(data.value[idx], reactive({ ...val }));
  } else {
    data.value.push(reactive({ ...val }));
  }

  tableKey.value = JSON.stringify(sortedRows.value);

  calcTotalPrice();
}
function allowOnlyNumbers(event) {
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
function emitValue(row, fieldName, id) {
  emit("updateInput", "rowsWorks", id, row, fieldName);
  saveState();
  calcTotalPrice();
}

function removeItem(id) {
  const idx = data.value.findIndex((el) => el.id === id);

  if (idx !== -1) {
    data.value.splice(idx, 1);
  }
  emit("remove", "rowsWorks", id);
  saveState();
  tableKey.value = JSON.stringify(sortedRows.value);
  calcTotalPrice();
}

function createCell(val, state, id) {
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
    const price = parseFloat(row.price) || 0;
    return sum + price;
  }, 0);
};

const openWindol = (val, id) => {
  idItems.value = id;
  showModal.value = val;
};

const changeStateModal = (val) => {
  showModal.value = val;
};

watchEffect(() => {
  if (showModal.value) {
    document.body.style.overflow = "hidden";
  } else {
    document.body.style.overflow = "";
  }
});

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
  <TheModalWindow
    v-if="showModal"
    tab="typeWork"
    :id="idItems"
    :class="{ showModal: isOpen }"
    @change-state-modal="changeStateModal"
    @create="createCell"
  />

  <div>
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

:deep(.group-row td) {
  height: auto;
  padding-top: 16px;
  padding-bottom: 6px;
  color: var(--muted);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  background: transparent !important;
  border-bottom: 1px solid var(--border-strong) !important;
}

.group-row__count {
  margin-left: 6px;
  font-weight: 400;
}
</style>
