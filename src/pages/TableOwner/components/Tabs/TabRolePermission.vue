<template>
  <app-table
    flat
    bordered
    :rows="filteredRoles"
    :columns="columns"
    v-model:pagination="pagination"
    row-key="id"
  >
    <template v-slot:body-cell="props">
      <q-td :props="props">
        <q-checkbox
          v-if="permissionKeys.includes(props.col.name)"
          v-model="props.row[props.col.name]"
          dense
          color="primary"
          @update:model-value="touchInput(props.row)"
        />

        <!-- @vue-expect-error баг, рантайм не меняем: type="string" нет среди типов q-input -->
        <q-input
          v-else
          v-model="props.row[props.col.name]"
          input-class="text-left"
          type="string"
          dense
          borderless
          @focus="touchInput(props.row)"
        />
      </q-td>
    </template>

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

    <template v-slot:body-cell-delete="props">
      <q-td :props="props">
        <q-btn
          v-if="props.row.isCreated"
          flat
          round
          dense
          color="primary"
          icon="edit"
          @click="
            storeOwner.createRoleWithPermissions(
              props.row,
              getPermissionIds(props.row)
            )
          "
        >
          <q-tooltip>Добавить</q-tooltip>
        </q-btn>

        <q-btn
          v-if="!props.row.isCreated"
          :disable="!props.row.isChanged"
          flat
          round
          dense
          color="primary"
          icon="sync"
          @click="
            storeOwner.handleCheckboxChange(
              getPermissionIds(props.row),
              props.row
            )
          "
        >
          <q-tooltip>Изменить</q-tooltip>
        </q-btn>

        <q-btn
          flat
          round
          dense
          color="negative"
          icon="delete"
          @click="storeOwner.handleDeleteRole(props.row)"
        >
          <q-tooltip>Удалить</q-tooltip>
        </q-btn>
      </q-td>
    </template>
  </app-table>
</template>

<script setup lang="ts">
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
  "defective",
  "materials",
  "warehouse",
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
