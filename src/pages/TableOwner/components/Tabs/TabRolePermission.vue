<template>
  <app-table v-model:pagination="pagination" :rows="filteredRoles" :columns="columns" row-key="id">
    <template #body-cell="{ row, col }">
      <Checkbox
        v-if="permissionKeys.includes(col.name)"
        v-model="row[col.name]"
        :aria-label="col.label"
        @update:model-value="touchInput(row)"
      />
      <Input v-else v-model="row[col.name]" class="cell-input min-w-32" :aria-label="col.label" @focus="touchInput(row)" />
    </template>

    <template #body-cell-accountNumber="{ pageIndex }">{{ pageIndex + 1 }}</template>

    <template #body-cell-createdAt="{ row }">{{ storeOwner.formatDate(row.createdAt) }}</template>

    <template #body-cell-delete="{ row }">
      <div class="flex items-center gap-1">
        <IconButton
          :icon="RefreshCw"
          label="Сохранить изменения"
          :disabled="!row.isChanged"
          @click="storeOwner.handleCheckboxChange(getPermissionIds(row), row)"
        />
        <IconButton :icon="Trash2" label="Удалить" danger @click="confirmDelete(`Удалить роль «${row.name}»?`, () => storeOwner.handleDeleteRole(row))" />
      </div>
    </template>
  </app-table>
</template>

<script setup lang="ts">
import { RefreshCw, Trash2 } from "@/lib/icons";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import IconButton from "@/components/base/IconButton.vue";
import { confirmDelete } from "@/services/confirm";
import { ref, computed } from "vue";
import { useOwner } from "@/stores/Owner";
import type { RoleRow } from "@/stores/Owner";
const storeOwner = useOwner();
const pagination = ref({
  sortBy: "createdAt",
  descending: true,
  rowsPerPage: 10,
});

const permissionKeys = [
  "arrival",
  "calculation",
  "orders",
  "can_write_orders",
  "can_delete_orders",
  "defective",
  "materials",
  "warehouse",
  "docs_dev",
];

// Колонки прав — по центру (чекбоксы)
const columns = computed(() =>
  storeOwner.columnRols.map((col) =>
    permissionKeys.includes(col.name) ? { ...col, align: "center" } : col
  )
);

function getPermissionIds(row: RoleRow) {
  return permissionKeys.filter((key) => row[key]);
}

const filteredRoles = computed(() =>
  storeOwner.rowsRole.filter((role) => role.name !== "Владелец")
);

const touchInput = (row: RoleRow) => {
  row.isChanged = true;
};
</script>
