<template>
  <div>
    <app-table :rows="data" :columns="columns" row-key="id" hide-bottom :pagination="{ rowsPerPage: 0 }">
      <template #body-cell-accountNumber="{ pageIndex }">{{ pageIndex + 1 }}</template>
    </app-table>
  </div>
</template>
<script setup lang="ts">
import { ref } from "vue";
import type { TableColumn } from "@/types/table";
import type { OrderFormMaterial } from "@/stores/Orders";
import { tr } from "@/i18n";
const props = defineProps<{
  rows?: OrderFormMaterial[];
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
    name: "quantity",
    align: "left",
    label: tr("Количество"),
    field: "quantity",
  },
]);
const data = props.rows;
</script>
