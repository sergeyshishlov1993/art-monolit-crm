<script setup lang="ts">
import { RefreshCw, Trash2 } from "@/lib/icons";
import { Input } from "@/components/ui/input";
import IconButton from "@/components/base/IconButton.vue";
import SearchInput from "@/components/base/SearchInput.vue";
import { useDefectiveTable } from "./composables/useDefectiveTable";
import { useDefectiveActions } from "./composables/useDefectiveActions";
import { useDefectiveFilters } from "./composables/useDefectiveFilters";

const { storeDefective, pagination } = useDefectiveTable();
const { handleUpdate, handleDelete, handlerFocusInput } = useDefectiveActions();
const { searchQuery } = useDefectiveFilters();
</script>

<template>
  <div class="page">
    <div class="page-header">
      <SearchInput v-model="searchQuery" placeholder="Поиск по браку" />
    </div>

    <app-table
      v-model:pagination="pagination"
      :rows="storeDefective.rows"
      :columns="storeDefective.columns"
      row-key="id"
      no-data-label="Брака нет"
    >
      <template #body-cell-accountNumber="{ pageIndex }">{{ pageIndex + 1 }}</template>

      <template #body-cell-createdAt="{ row }">{{ storeDefective.formatDate(row.createdAt) }}</template>

      <template #body-cell="{ row, col }">
        <Input
          v-if="col.name === 'quantity'"
          v-model.number="row.quantity"
          v-numeric
          type="number"
          class="cell-input w-24"
          :aria-label="col.label"
          @focus="handlerFocusInput(row)"
        />
        <template v-else>{{ row[col.name] }}</template>
      </template>

      <template #body-cell-delete="{ row }">
        <div class="flex items-center gap-1">
          <IconButton
            v-if="!row.isCreated"
            :icon="RefreshCw"
            label="Сохранить изменения"
            :disabled="!row.isChanged"
            @click="handleUpdate(row)"
          />
          <IconButton :icon="Trash2" label="Удалить" danger @click="handleDelete(row)" />
        </div>
      </template>
    </app-table>
  </div>
</template>
