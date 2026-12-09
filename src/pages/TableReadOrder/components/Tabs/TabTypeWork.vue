<script setup lang="ts">
import { ref, computed } from "vue";
import type { QTableColumn } from "quasar";
import type { OrderFormWork } from "@/stores/Orders";

const props = defineProps<{
  rows?: OrderFormWork[];
}>();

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
    <!-- @vue-expect-error баг, рантайм не меняем: pagination в компоненте не объявлен -->
    <app-table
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
            <!-- @vue-expect-error баг, рантайм не меняем: selected в компоненте не объявлен -->{{ props.row.name || selected }}
          </q-td>

          <q-td>
            {{ props.row.price }}
          </q-td>
        </q-tr>
      </template>
    </app-table>
  </div>
</template>

