<template>
  <app-table
    v-model:pagination="pagination"
    :rows="storeOwner.rowsUser"
    :columns="storeOwner.columnsUser"
    row-key="id"
    :loading="loading"
  >
    <template #body-cell-accountNumber="{ pageIndex }">{{ pageIndex + 1 }}</template>

    <template #body-cell-role="{ row }">
      <Select
        v-if="row.name !== 'Владелец'"
        :model-value="selectedRoles[row.id] ?? undefined"
        @update:model-value="(v) => { selectedRoles[row.id] = (v as string) ?? null; handleRoleChange(row.id, row); }"
      >
        <SelectTrigger class="min-w-40" :aria-label="$t('Роль')"><SelectValue :placeholder="$t('Роль')" /></SelectTrigger>
        <SelectContent>
          <SelectItem v-for="opt in storeOwner.optionsRole" :key="opt.id" :value="opt.id">{{ opt.name }}</SelectItem>
        </SelectContent>
      </Select>
    </template>

    <template #body-cell-address="{ row }">
      <!-- «Все магазины» — id null; в Select значение должно быть строкой -->
      <Select
        v-if="row.name !== 'Владелец'"
        :model-value="toKey(selectedStores[row.id])"
        @update:model-value="(v) => { selectedStores[row.id] = fromKey(v as string); handleStoreChange(row.id, row); }"
      >
        <SelectTrigger class="min-w-44" :aria-label="$t('Магазин')"><SelectValue :placeholder="$t('Магазин')" /></SelectTrigger>
        <SelectContent>
          <SelectItem v-for="opt in storeOwner.storeOptions" :key="toKey(opt.id)" :value="toKey(opt.id)">{{ $td(opt.name) }}</SelectItem>
        </SelectContent>
      </Select>
    </template>

    <template #body-cell-createdAt="{ row }">{{ storeOwner.formatDate(row.createdAt) }}</template>

    <template #body-cell="{ row, col }">
      <Input
        :model-value="row[col.name]"
        class="cell-input min-w-32"
        :aria-label="col.label"
        :readonly="col.name === 'name' && row.name === 'Владелец'"
        @update:model-value="(value) => (row[col.name] = String(value ?? '').trim())"
        @focus="touchInput(row)"
      />
    </template>

    <template #body-cell-delete="{ row }">
      <div class="flex items-center gap-1">
        <SaveButton
          :changed="row.isChanged"
          @click="storeOwner.updateUser({ ...row, selectedRoleId: selectedRoles[row.id] })"
        />
        <IconButton
          v-if="!row.isCreated"
          :icon="LogOut"
          :label="$t('Завершить сеансы')"
          @click="confirmDelete($t('Разлогинить «{0}» на всех устройствах? Ваш текущий вход останется.', [row.name]), () => storeOwner.endSessions(row), { title: $t('Завершить сеансы'), okLabel: $t('Завершить') })"
        />
        <IconButton v-if="row.name !== 'Владелец'" :icon="Trash2" :label="$t('Удалить')" danger @click="confirmDelete($t('Удалить пользователя «{0}»?', [row.name]), () => storeOwner.handleDeleteUser(row))" />
      </div>
    </template>
  </app-table>
</template>

<script setup lang="ts">
import { LogOut, Trash2 } from "@/lib/icons";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import IconButton from "@/components/base/IconButton.vue";
import SaveButton from "@/components/base/SaveButton.vue";
import { confirmDelete } from "@/services/confirm";
import { ref, reactive, onMounted, watch } from "vue";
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
const ALL = "__all__";
const toKey = (id: string | null | undefined) => id ?? ALL;
const fromKey = (key: string) => (key === ALL ? null : key);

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

// список перечитан (например, после создания из окна) — проставить роль и магазин новым строкам
watch(
  () => storeOwner.rowsUser,
  () => {
    initializeRoles();
    initializeStores();
  }
);

// пока пользователи и роли не пришли и не проставлены в селекты — скелетон (иначе таблица моргает)
const loading = ref(true);
onMounted(async () => {
  await Promise.all([
    storeOwner.getAllUsers().then(() => {
      initializeRoles();
      initializeStores();
    }),
    storeOwner.getAllRows(),
  ]).finally(() => (loading.value = false));
});

const touchInput = (row: UserTableRow) => {
  row.isChanged = true;
};
</script>
