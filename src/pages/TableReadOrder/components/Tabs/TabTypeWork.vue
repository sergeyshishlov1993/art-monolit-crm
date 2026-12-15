<script setup lang="ts">
import { ref, computed } from "vue";
import { TableCell, TableRow } from "@/components/ui/table";
import type { TableColumn } from "@/types/table";
import type { OrderFormWork } from "@/stores/Orders";
import { tr } from "@/i18n";

const props = defineProps<{
  rows?: OrderFormWork[];
}>();

const columns = ref<TableColumn[]>([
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
]);
// строки работ + заголовки групп (header); rows не обязательный, как и раньше — useOrderTabs передаёт его всегда
const data = ref<(OrderFormWork & { header?: string })[]>([
  { id: crypto.randomUUID(), header: "На стелі" },
  { id: crypto.randomUUID(), header: "На плиті" },
  ...props.rows!,
]);

const groupCount = (title: string) => data.value.filter((row) => row.parentTitle === title).length;

const sortedRows = computed(() => {
  const headers = data.value.filter((row) => row.header);
  const result: typeof data.value = [];

  headers.forEach((header) => {
    const relatedRows = data.value.filter(
      (row) => row.parentTitle === header.header
    );
    if (relatedRows.length) result.push(header, ...relatedRows);
  });

  return result;
});
</script>

<template>
  <div>
    <app-table :rows="sortedRows" :columns="columns" row-key="id" hide-bottom :pagination="{ rowsPerPage: 0 }">
      <template #body="{ row }">
        <TableRow v-if="row.header" class="group-row">
          <TableCell :colspan="columns.length">
            {{ row.header }}
            <span class="group-row__count">{{ groupCount(row.header) }}</span>
          </TableCell>
        </TableRow>

        <TableRow v-else>
          <TableCell>{{ row.name }}</TableCell>
          <TableCell>{{ row.price }}</TableCell>
        </TableRow>
      </template>
    </app-table>
  </div>
</template>
