<script setup lang="ts">
import { ref } from "vue";
import StockItemDialog from "@/components/Block/StockItemDialog.vue";
import { useWarehouseLogic } from "./composables/useWarehouseLogic";
import { useWarehouseSearch } from "./composables/useWarehouseSearch";
import {
  allowOnlyNumbers,
  handlerFocusInput,
} from "./composables/useWarehouseInputs";

const { storeWarehouse } = useWarehouseLogic();
const { searchQuery, pagination } = useWarehouseSearch();

const showAdd = ref(false);
const addFields = storeWarehouse.columns.filter((c) => !["accountNumber", "createdAt", "delete", "defective"].includes(c.name));
</script>

<template>
  <div class="page">
    <div class="page-header">
      <h1 class="page-title">Склад</h1>
      <div class="row items-center q-gutter-sm">
        <q-input
          class="search"
          v-model="searchQuery"
          outlined
          dense
          placeholder="Поиск по складу"
          clearable
        >
          <template #prepend><q-icon name="search" /></template>
        </q-input>
        <q-btn unelevated color="primary" icon="add" label="Добавить" no-caps @click="showAdd = true" />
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
          <!-- @vue-expect-error баг, рантайм не меняем: type="string" нет среди типов q-input -->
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

    <stock-item-dialog
      v-model="showAdd"
      title="Новая позиция на складе"
      :fields="addFields"
      :required="['name', 'length', 'width', 'thickness', 'quantity']"
      :save="storeWarehouse.createItem"
    />
  </div>
</template>

<style lang="scss" scoped>
.search {
  width: 320px;
}
</style>
