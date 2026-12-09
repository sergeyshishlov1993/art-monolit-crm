<script setup>
import { useDefectiveTable } from "./composables/useDefectiveTable";
import { useDefectiveActions } from "./composables/useDefectiveActions";
import { useDefectiveFilters } from "./composables/useDefectiveFilters";

const { storeDefective, pagination } = useDefectiveTable();
const { handleUpdate, handlerFocusInput } = useDefectiveActions();
const { searchQuery, fetchSearchResults } = useDefectiveFilters();
</script>

<template>
  <div class="page">
    <div class="page-header">
      <h1 class="page-title">Брак</h1>
      <q-input
        class="search"
        v-model="searchQuery"
        @update:model-value="fetchSearchResults()"
        outlined
        dense
        placeholder="Поиск по браку"
        clearable
      >
        <template #prepend><q-icon name="search" /></template>
      </q-input>
    </div>

    <app-table
      :rows="storeDefective.rows"
      :columns="storeDefective.columns"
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
          {{ storeDefective.formatDate(props.row.createdAt) }}
        </q-td>
      </template>

      <template v-slot:body-cell="props">
        <q-td :props="props">
          <template v-if="props.col.name !== 'quantity'">
            {{ props.row[props.col.name] }}
          </template>
          <q-input
            v-else
            v-model.number="props.row.quantity"
            input-class="text-start"
            type="number"
            dense
            borderless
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
            @click="handleUpdate(props.row)"
          >
            <q-tooltip>Изменить</q-tooltip>
          </q-btn>

          <q-btn
            flat
            round
            dense
            color="negative"
            icon="delete"
            @click="storeDefective.handleDelete(props.row)"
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
