<template>
  <div>
    <app-table :rows="data" :columns="columns" row-key="id" hide-bottom :pagination="{ rowsPerPage: 0 }">
      <template #body-cell-accountNumber="{ rowIndex }">{{ rowIndex + 1 }}</template>
    </app-table>
  </div>
</template>
<script setup lang="ts">
import { ref, computed } from "vue";
import type { TableColumn } from "@/types/table";
import type { OrderFormDead } from "@/stores/Orders";
import { tr } from "@/i18n";

const props = defineProps<{
  rows?: OrderFormDead[];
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
    name: "deadName",
    align: "left",
    label: tr("Имя"),
    field: "deadName",
  },

  {
    name: "deadSecondName",
    align: "left",
    label: tr("Фамилия"),
    field: "deadSecondName",
  },
  {
    name: "deadSurName",
    align: "left",
    label: tr("Отчество"),
    field: "deadSurName",
  },

  {
    name: "deadDateBirth",
    align: "left",
    label: tr("Дата рождения"),
    field: "deadDateBirth",
  },

  {
    name: "deadDateDeath",
    align: "left",
    label: tr("Дата смерти"),
    field: "deadDateDeath",
  },

  {
    name: "epitaph",
    align: "left",
    label: tr("Эпитафия"),
    field: "epitaph",
    classes: "whitespace-pre-line",
  },
]);
const data = computed(() => props.rows);
</script>
