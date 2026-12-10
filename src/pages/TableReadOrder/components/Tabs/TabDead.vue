<template>
  <div>
    <app-table :rows="data" :columns="columns" row-key="id" hide-bottom :pagination="{ rowsPerPage: 0 }">
      <template #body-cell-accountNumber="{ pageIndex }">{{ pageIndex + 1 }}</template>
    </app-table>
  </div>
</template>
<script setup lang="ts">
import { ref, computed } from "vue";
import type { TableColumn } from "@/types/table";
import type { OrderFormDead } from "@/stores/Orders";

const props = defineProps<{
  rows?: OrderFormDead[];
}>();

const columns = ref<TableColumn[]>([
  {
    name: "accountNumber",
    required: true,
    label: "Номер",
    align: "left",
    field: "accountNumber",
  },
  {
    name: "deadName",
    align: "left",
    label: "Имя",
    field: "deadName",
  },

  {
    name: "deadSecondName",
    align: "left",
    label: "Фамилия",
    field: "deadSecondName",
  },
  {
    name: "deadSurName",
    align: "left",
    label: "Отчество",
    field: "deadSurName",
  },

  {
    name: "deadDateBirth",
    align: "left",
    label: "Дата рождения",
    field: "deadDateBirth",
  },

  {
    name: "deadDateDeath",
    align: "left",
    label: "Дата смерти",
    field: "deadDateDeath",
  },
]);
const data = computed(() => props.rows);
</script>
