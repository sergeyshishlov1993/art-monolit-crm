<script setup>
import { useMaterialsFilters } from "./composables/useMaterialsFilters";
import { useMaterialsActions } from "./composables/useMaterialsActions";
import { useMaterialsPDF } from "./composables/useMaterialsPDF";
import { useMaterialsTable } from "./composables/useMaterialsTable";
import { useMaterialsStoreInit } from "./composables/useMaterialsStoreInit";

const { searchQuery, fetchSearchResults } = useMaterialsFilters();
const {
  handleAdd,
  allowOnlyNumbers,
  handlerFocusInput,
  handleUpdate,
  clearTableMaterials,
} = useMaterialsActions();
const { generatePDF } = useMaterialsPDF();
const { storeMaterials, pagination } = useMaterialsTable();

useMaterialsStoreInit();
</script>

<template>
  <div class="page">
    <div class="page-header">
      <h1 class="page-title">Материалы</h1>
      <div class="row items-center q-gutter-sm">
        <q-input
          class="search"
          v-model="searchQuery"
          @update:model-value="fetchSearchResults()"
          outlined
          dense
          placeholder="Поиск по материалам"
          clearable
        >
          <template #prepend><q-icon name="search" /></template>
        </q-input>
        <q-btn outline color="primary" icon="picture_as_pdf" label="Сгенерировать PDF" no-caps @click="generatePDF" />
        <q-btn unelevated color="primary" text-color="black" icon="add" label="Добавить" no-caps @click="storeMaterials.addRow" />
      </div>
    </div>

    <app-table
      :rows="storeMaterials.rows"
      :columns="storeMaterials.columns"
      v-model:pagination="pagination"
      row-key="id"
    >
      <template v-slot:body-cell-accountNumber="props">
        <q-td
          :props="props"
          :class="{ 'highlight-cell': props.row.isCreateMenedger }"
        >
          {{ props.pageIndex + 1 }}
        </q-td>
      </template>

      <template v-slot:body-cell="props">
        <q-td
          :props="props"
          :class="{ 'highlight-cell': props.row.isCreateMenedger }"
        >
          <q-input
            v-model.number="props.row[props.col.name]"
            input-class="text-left"
            type="string"
            dense
            borderless
            @keypress="allowOnlyNumbers($event, props.col.name)"
            @focus="handlerFocusInput(props.row)"
          ></q-input>
        </q-td>
      </template>

      <template v-slot:body-cell-createdAt="props">
        <q-td
          :props="props"
          :class="{ 'highlight-cell': props.row.isCreateMenedger }"
        >
          {{ storeMaterials.formatDate(props.row.createdAt) }}
        </q-td>
      </template>

      <template v-slot:body-cell-delete="props">
        <q-td
          :props="props"
          class="text-center"
          :class="{ 'highlight-cell': props.row.isCreateMenedger }"
        >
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
            v-if="props.row.isCreated"
            :disable="!props.row.isChanged"
            flat
            round
            dense
            color="primary"
            icon="edit"
            @click="handleAdd(props.row)"
          >
            <q-tooltip>Добавить</q-tooltip>
          </q-btn>

          <q-btn
            flat
            round
            dense
            color="negative"
            icon="delete"
            @click="storeMaterials.handleDelete(props.row)"
          >
            <q-tooltip>Удалить</q-tooltip>
          </q-btn>
        </q-td>
      </template>
    </app-table>

    <div class="row items-center justify-between">
      <div>
        <span class="text-muted">Общий вес:</span>
        <span class="total-weight">
          {{ storeMaterials.calculateTotalWeight().toLocaleString("ru-RU") }} кг
        </span>
      </div>
      <div class="row q-gutter-sm">
        <q-btn flat color="negative" icon="clear" label="Очистить" no-caps @click="clearTableMaterials()" />
        <q-btn
          :disable="!storeMaterials.rows.length"
          unelevated
          color="primary"
          text-color="black"
          icon="add_circle"
          label="Внести в приход"
          no-caps
          @click="storeMaterials.transferDataToArrival()"
        />
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.search {
  width: 320px;
}

.total-weight {
  margin-left: 6px;
  font-size: 18px;
  font-weight: 600;
}

// Строки, созданные менеджером
.highlight-cell {
  background-color: rgba(245, 165, 36, 0.16) !important;
}
</style>
