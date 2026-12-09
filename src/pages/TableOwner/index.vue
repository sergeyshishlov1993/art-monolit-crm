<template>
  <div class="page">
    <div class="page-header">
      <h1 class="page-title">Владелец</h1>
      <q-btn
        unelevated
        color="primary"
       
        icon="add"
        :label="activeTab.addLabel"
        no-caps
        @click="showAdd = true"
      />
    </div>

    <q-tabs
      v-model="currentTab"
      dense
      no-caps
      align="left"
      active-color="primary"
      indicator-color="primary"
      class="tabs text-muted"
    >
      <q-tab v-for="tab in tabs" :key="tab.name" :name="tab.name" :label="tab.name" />
    </q-tabs>

    <component :is="activeTab.component" />

    <add-item-dialog
      v-model="showAdd"
      :title="activeTab.addLabel"
      :fields="activeTab.fields"
      :required="activeTab.required"
      :save="activeTab.save"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import type { QTableColumn } from "quasar";
import { useOwner } from "@/stores/Owner";
import AddItemDialog from "@/components/Block/AddItemDialog.vue";
import type { FormField, FormValue } from "@/components/Block/AddItemDialog.vue";
import TabRolePermission from "./components/Tabs/TabRolePermission.vue";
import TabUsers from "./components/Tabs/TabUsers.vue";
import TabStores from "./components/Tabs/TabStores.vue";

const storeOwner = useOwner();

// Права роли — те же ключи, что колонки-чекбоксы во вкладке ролей
const permissionKeys = ["arrival", "calculation", "orders", "can_write_orders", "defective", "materials", "warehouse"];
const labelOf = (columns: QTableColumn[], name: string) => columns.find((c) => c.name === name)?.label ?? name;
const text = (v: FormValue | undefined) => String(v ?? "").trim();

const showAdd = ref(false);

const tabs = computed(() => [
  {
    name: "Роли и разрешения",
    component: TabRolePermission,
    addLabel: "Добавить роль",
    fields: [
      { name: "name", label: labelOf(storeOwner.columnRols, "name"), type: "text" },
      ...permissionKeys.map((key) => ({ name: key, label: labelOf(storeOwner.columnRols, key), type: "checkbox" })),
    ] as FormField[],
    required: ["name"],
    save: (data: Record<string, FormValue>) =>
      storeOwner.createRole({ name: text(data.name), permissionIds: permissionKeys.filter((key) => data[key]) }),
  },
  {
    name: "Магазины",
    component: TabStores,
    addLabel: "Добавить магазин",
    fields: [{ name: "name", label: labelOf(storeOwner.columnStores, "name"), type: "text" }] as FormField[],
    required: ["name"],
    save: (data: Record<string, FormValue>) => storeOwner.createStore({ name: text(data.name) }),
  },
  {
    name: "Пользователи",
    component: TabUsers,
    addLabel: "Добавить пользователя",
    fields: [
      { name: "name", label: labelOf(storeOwner.columnsUser, "name"), type: "text" },
      { name: "password", label: labelOf(storeOwner.columnsUser, "password"), type: "password" },
      {
        name: "address",
        label: labelOf(storeOwner.columnsUser, "address"),
        type: "select",
        options: storeOwner.storeOptions.map((s) => ({ label: s.name ?? "", value: s.name })),
      },
      {
        name: "roleId",
        label: labelOf(storeOwner.columnsUser, "role"),
        type: "select",
        options: storeOwner.optionsRole.map((r) => ({ label: r.name ?? "", value: r.id })),
      },
    ] as FormField[],
    required: ["name", "password"],
    save: (data: Record<string, FormValue>) =>
      storeOwner.createUser({
        name: text(data.name),
        password: text(data.password),
        address: (data.address as string | undefined) ?? null,
        roleId: (data.roleId as string | undefined) ?? null,
      }),
  },
]);
const currentTab = ref("Роли и разрешения");
// currentTab меняет только q-tabs по именам из tabs — вкладка всегда находится
const activeTab = computed(() => tabs.value.find((tab) => tab.name === currentTab.value)!);

onMounted(async () => {
  await storeOwner.getAllUsers();
  await storeOwner.getAllRows();
  await storeOwner.getAllStores();
});
</script>

<style lang="scss" scoped>
.tabs {
  border-bottom: 1px solid var(--border);
}
</style>
