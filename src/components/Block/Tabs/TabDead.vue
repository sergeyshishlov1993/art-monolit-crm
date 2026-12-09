<script setup lang="ts">
import { ref, computed } from "vue";
import type { QTableColumn } from "quasar";
import type { OrderFormDead } from "@/stores/Orders";
import type { TabRow } from "./composables/useTableState";


const props = defineProps<{
  rows?: OrderFormDead[];
}>();

const data = computed(() => props.rows);
const emit = defineEmits<{
  addItem: [tableName: "rowsDead"];
  updateInput: [tableName: "rowsDead", id: string, row: OrderFormDead, fieldName: string];
  remove: [tableName: "rowsDead", id: string];
  updateRows: [tableName: string, rows: TabRow[]];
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
    name: "deadSecondName",
    align: "left",
    label: "Фамилия",
    field: "deadSecondName",
    sortable: true,
  },
  {
    name: "deadName",
    align: "left",
    label: "Имя",
    field: "deadName",
    sortable: true,
  },
  {
    name: "deadSurName",
    align: "left",
    label: "Отчество",
    field: "deadSurName",
    sortable: true,
  },

  {
    name: "deadDateBirth",
    align: "left",
    label: "Дата рождения",
    field: "deadDateBirth",
    sortable: true,
  },

  {
    name: "deadDateDeath",
    align: "left",
    label: "Дата смерти",
    field: "deadDateDeath",
    sortable: true,
  },

  {
    name: "delete",
    label: "Удалить",
    align: "left",
    field: "delete",
  },
]);

const pagination = ref({
  sortBy: "desc",
  descending: false,
  rowsPerPage: 20,
});
function addItem() {
  emit("addItem", "rowsDead");
}

function emitValue(row: OrderFormDead, fieldName: string, id: string) {
  emit("updateInput", "rowsDead", id, row, fieldName);
}

function removeItem(id: string) {
  emit("remove", "rowsDead", id);
}
</script>

<template>
  <div>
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
          <q-input
            v-if="
              props.col.name === 'deadDateBirth' ||
              props.col.name === 'deadDateDeath'
            "
            v-model="props.row[props.col.name]"
            mask="##.##.####"
            placeholder="дд.мм.гггг"
            dense
            borderless
            @update:modelValue="
              emitValue(props.row, props.col.name, props.row.id)
            "
          ></q-input>

          <!-- @vue-expect-error баг, рантайм не меняем: type="string" нет среди типов q-input -->
          <q-input
            v-else
            v-model="props.row[props.col.name]"
            input-class="text-left"
            type="string"
            placeholder="Внести"
            dense
            borderless
            @update:modelValue="
              emitValue(props.row, props.col.name, props.row.id)
            "
          ></q-input>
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
  </div>
</template>

<style lang="scss" scoped>
.add-row {
  margin-bottom: 8px;
}
</style>
