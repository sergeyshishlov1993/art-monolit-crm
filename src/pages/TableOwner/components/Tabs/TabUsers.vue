<template>
  <app-table
    flat
    bordered
    :rows="storeOwner.rowsUser"
    :columns="storeOwner.columnsUser"
    v-model:pagination="pagination"
    row-key="id"
  >
    <template v-slot:body-cell-accountNumber="props">
      <q-td :props="props">
        {{ props.pageIndex + 1 }}
      </q-td>
    </template>

    <template v-slot:body-cell-role="props">
      <q-td :props="props">
        <q-select
          v-if="props.row.name !== 'Владелец'"
          v-model="selectedRoles[props.row.id]"
          :options="storeOwner.optionsRole"
          outlined
          dense
          emit-value
          map-options
          option-value="id"
          option-label="name"
          @update:model-value="handleRoleChange(props.row.id, props.row)"
        />
      </q-td>
    </template>

    <template v-slot:body-cell-address="props">
      <q-td :props="props">
        <q-select
          v-if="props.row.name !== 'Владелец'"
          v-model="selectedStores[props.row.id]"
          :options="storeOwner.storeOptions"
          outlined
          dense
          emit-value
          map-options
          option-value="id"
          option-label="name"
          @update:model-value="handleStoreChange(props.row.id, props.row)"
        />
      </q-td>
    </template>

    <template v-slot:body-cell-createdAt="props">
      <q-td :props="props">
        {{ storeOwner.formatDate(props.row.createdAt) }}
      </q-td>
    </template>

    <template v-slot:body-cell="props">
      <q-td :props="props">
        <!-- @vue-expect-error баг, рантайм не меняем: type="string" нет среди типов q-input (по типам q-input value ещё и не только строка, а .trim() — строковый) -->
        <q-input
          v-if="props.col.name !== 'createdAt'"
          v-model="props.row[props.col.name]"
          input-class="text-start"
          type="string"
          dense
          borderless
          :readonly="props.col.name === 'name' && props.row.name === 'Владелец'"
          @update:model-value="
            (value) => (props.row[props.col.name] = value.trim())
          "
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
          @click="
            trimAllFields(props.row);
            storeOwner.createUserAssignRole({
              ...props.row,
              selectedRoleId: selectedRoles[props.row.id],
            });
          "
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
          @click="
            storeOwner.updateUser({
              ...props.row,
              selectedRoleId: selectedRoles[props.row.id],
            })
          "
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
          v-if="props.row.name !== 'Владелец'"
          @click="storeOwner.handleDeleteUser(props.row)"
        >
          <q-tooltip>Удалить</q-tooltip>
        </q-btn>
      </q-td>
    </template>
  </app-table>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import { useOwner } from "@/stores/Owner";
import type { UserTableRow } from "@/stores/Owner";

const storeOwner = useOwner();
const pagination = ref({
  sortBy: "createdAt",
  descending: true,
  rowsPerPage: 10,
});

// id пользователя → id выбранной роли / магазина
const selectedRoles = reactive<Record<string, string | null>>({});
const selectedStores = reactive<Record<string, string | null>>({});

const handleStoreChange = (userId: string, row: UserTableRow) => {
  const storeId = selectedStores[userId];
  const store = storeOwner.storeOptions.find((s) => s.id === storeId);

  const user = storeOwner.rowsUser.find((u) => u.id === userId);

  touchInput(row);
  if (user) {
    user.address = store ? store.name : "";
  }
};

const initializeRoles = () => {
  storeOwner.rowsUser.forEach((user) => {
    selectedRoles[user.id] = user.roles?.[0]?.id || null;
  });
};

const initializeStores = () => {
  storeOwner.rowsUser.forEach((user) => {
    const store = storeOwner.storeOptions.find((s) => s.name === user.address);
    selectedStores[user.id] = store ? store.id : null;
  });
};

const handleRoleChange = (userId: string, row: UserTableRow) => {
  touchInput(row);
};

const trimAllFields = (row: Record<string, unknown>) => {
  Object.keys(row).forEach((key) => {
    if (typeof row[key] === "string") {
      row[key] = row[key].trim();
    }
  });
};

onMounted(() => {
  storeOwner.getAllUsers().then(() => {
    initializeRoles();
    initializeStores();
  });

  storeOwner.getAllRows();
});

const touchInput = (row: UserTableRow) => {
  row.isChanged = true;
};
</script>
