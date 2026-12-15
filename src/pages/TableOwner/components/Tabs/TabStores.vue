<template>
  <app-table v-model:pagination="pagination" :rows="storeOwner.rowsStores" :columns="storeOwner.columnStores" row-key="id">
    <template #body-cell-accountNumber="{ pageIndex }">{{ pageIndex + 1 }}</template>

    <template #body-cell-createdAt="{ row }">{{ storeOwner.formatDate(row.createdAt) }}</template>

    <template #body-cell="{ row, col }">
      <Input v-model="row[col.name]" class="cell-input min-w-32" :aria-label="col.label" @focus="touchInput(row)" />
    </template>

    <template #body-cell-delete="{ row }">
      <div class="flex items-center gap-1">
        <SaveButton :changed="row.isChanged" @click="storeOwner.updateStore(row)" />
        <IconButton :icon="Trash2" :label="$t('Удалить')" danger @click="confirmDelete($t('Удалить магазин «{0}»?', [row.name]), () => storeOwner.handleDeleteStores(row))" />
      </div>
    </template>
  </app-table>
</template>

<script setup lang="ts">
import { Trash2 } from "@/lib/icons";
import { Input } from "@/components/ui/input";
import IconButton from "@/components/base/IconButton.vue";
import SaveButton from "@/components/base/SaveButton.vue";
import { confirmDelete } from "@/services/confirm";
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
