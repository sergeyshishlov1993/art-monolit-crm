<script setup>
import { useWarehouseLogic } from "./composables/useWarehouseLogic";
import { useWarehouseSearch } from "./composables/useWarehouseSearch";
import {
  allowOnlyNumbers,
  handlerFocusInput,
} from "./composables/useWarehouseInputs";

const { storeWarehouse } = useWarehouseLogic();
const { searchQuery, pagination, fetchSearchResults } = useWarehouseSearch();
</script>

<template>
  <div class="page">
    <div class="page-header">
      <h1 class="page-title">Склад</h1>
      <div class="row items-center q-gutter-sm">
        <q-input
          class="search"
          v-model="searchQuery"
          @update:model-value="fetchSearchResults()"
          outlined
          dense
          placeholder="Поиск по складу"
          clearable
        >
          <template #prepend><q-icon name="search" /></template>
        </q-input>
        <q-btn unelevated color="primary" text-color="black" icon="add" label="Добавить" no-caps @click="storeWarehouse.addRow" />
      </div>
    </div>

    <app-table
      :rows="storeWarehouse.rows"
      :columns="storeWarehouse.columns"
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
          {{ storeWarehouse.formatDate(props.row.createdAt) }}
        </q-td>
      </template>

      <template v-slot:body-cell="props">
        <q-td :props="props">
          <q-input
            v-if="props.col.name !== 'createdAt'"
            v-model.number="props.row[props.col.name]"
            input-class="text-start"
            type="string"
            dense
            borderless
            @focus="handlerFocusInput(props.row)"
            @keypress="allowOnlyNumbers($event, props.col.name)"
          ></q-input>
        </q-td>
      </template>

      <template v-slot:body-cell-delete="props">
        <q-td :props="props" class="text-center">
          <q-btn
            v-if="!props.row.isCreated"
            :disable="!props.row.isChanged"
            flat
            round
            dense
            color="primary"
            icon="sync"
            @click="storeWarehouse.handleUpdate(props.row)"
          >
            <q-tooltip>Изменить</q-tooltip>
          </q-btn>

          <q-btn
            v-if="props.row.isCreated"
            :disable="!props.row.isChanged"
            flat
            round
            dense
            color="primary"
            icon="edit"
            @click="storeWarehouse.handleAdd(props.row)"
          >
            <q-tooltip>Добавить</q-tooltip>
          </q-btn>

          <q-btn
            flat
            round
            dense
            color="negative"
            icon="delete"
            @click="storeWarehouse.handleDelete(props.row)"
          >
            <q-tooltip>Удалить</q-tooltip>
          </q-btn>
        </q-td>
      </template>
    </app-table>
  </div>
</template>

<style lang="scss" scoped>
.search {
  width: 320px;
}
</style>
