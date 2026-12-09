<script setup>
import { useArrivalTable } from "./composables/useArrivalTable";
import { useArrivalActions } from "./composables/useArrivalActions";
import { useArrivalFilters } from "./composables/useArrivalFilters";

const { storeArrival, pagination } = useArrivalTable();
const { handlerFocusInput, allowOnlyNumbers, clearTableArrival } =
  useArrivalActions();
const { searchQuery, fetchSearchResults } = useArrivalFilters();
</script>

<template>
  <div class="page">
    <div class="page-header">
      <h1 class="page-title">Приход</h1>
      <div class="row items-center q-gutter-sm">
        <q-input
          class="search"
          v-model="searchQuery"
          @update:model-value="fetchSearchResults()"
          outlined
          dense
          placeholder="Поиск по приходу"
          clearable
        >
          <template #prepend><q-icon name="search" /></template>
        </q-input>
        <q-btn unelevated color="primary" text-color="black" icon="add" label="Добавить" no-caps @click="storeArrival.addRow" />
      </div>
    </div>

    <app-table
      :rows="storeArrival.rows"
      :columns="storeArrival.columns"
      v-model:pagination="pagination"
      row-key="id"
      :key="storeArrival.rows.length"
    >
      <template v-slot:body-cell-accountNumber="props">
        <q-td :props="props">
          {{ props.pageIndex + 1 }}
        </q-td>
      </template>

      <template v-slot:body-cell-createdAt="props">
        <q-td :props="props">
          {{ storeArrival.formatDate(props.row.createdAt) }}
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
            @keypress="allowOnlyNumbers($event, props.col.name)"
            @focus="handlerFocusInput(props.row)"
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
            @click="storeArrival.handleUpdate(props.row)"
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
            @click="storeArrival.handleAdd(props.row)"
          >
            <q-tooltip>Добавить</q-tooltip>
          </q-btn>

          <q-btn
            flat
            round
            dense
            color="negative"
            icon="delete"
            @click="storeArrival.handleDelete(props.row)"
          >
            <q-tooltip>Удалить</q-tooltip>
          </q-btn>
        </q-td>
      </template>
    </app-table>

    <div class="row justify-end q-gutter-sm">
      <q-btn flat color="negative" icon="clear" label="Очистить" no-caps @click="clearTableArrival()" />
      <q-btn
        :disable="storeArrival.hasUnsavedChanges || !storeArrival.rows.length"
        unelevated
        color="primary"
        text-color="black"
        icon="add_circle"
        label="Внести в склад"
        no-caps
        @click="storeArrival.transferDataToWarehouse()"
      />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.search {
  width: 320px;
}
</style>
