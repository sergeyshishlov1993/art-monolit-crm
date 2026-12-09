<template>
  <app-table
    flat
    bordered
    :rows="storeOwner.rowsStores"
    :columns="storeOwner.columnStores"
    v-model:pagination="pagination"
    row-key="id"
  >
    <template v-slot:body-cell-accountNumber="props">
      <q-td :props="props">
        {{ props.pageIndex + 1 }}
      </q-td>
    </template>

    <template v-slot:body-cell-createdAt="props">
      <q-td :props="props">
        {{ storeOwner.formatDate(props.row.createdAt) }}
      </q-td>
    </template>

    <template v-slot:body-cell="props">
      <q-td :props="props">
        <!-- @vue-expect-error баг, рантайм не меняем: type="string" нет среди типов q-input -->
        <q-input
          v-if="props.col.name !== 'createdAt'"
          v-model="props.row[props.col.name]"
          input-class="text-start"
          type="string"
          dense
          borderless
          @focus="touchInput(props.row)"
        ></q-input>
      </q-td>
    </template>

    <template v-slot:body-cell-delete="props">
      <q-td :props="props">
        <q-btn
          flat
          round
          dense
          color="primary"
          icon="edit"
          @click="storeOwner.createStore(props.row)"
          v-if="props.row.isCreated"
        >
          <q-tooltip>Добавить</q-tooltip>
        </q-btn>

        <q-btn
          :disable="!props.row.isChanged"
          flat
          round
          dense
          color="primary"
          icon="sync"
          @click="storeOwner.updateStore(props.row)"
          v-if="!props.row.isCreated"
        >
          <q-tooltip>Изменить</q-tooltip>
        </q-btn>

        <q-btn
          flat
          round
          dense
          color="negative"
          icon="delete"
          @click="storeOwner.handleDeleteStores(props.row)"
        >
          <q-tooltip>Удалить</q-tooltip>
        </q-btn>
      </q-td>
    </template>
  </app-table>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useOwner } from "@/stores/Owner";
import type { StoreTableRow } from "@/stores/Owner";

const storeOwner = useOwner();
const pagination = ref({
  sortBy: "createdAt",
  descending: true,
  rowsPerPage: 10,
});

const touchInput = (row: StoreTableRow) => {
  row.isChanged = true;
};
</script>
