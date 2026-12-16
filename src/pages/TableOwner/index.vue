<template>
  <div class="page">
    <div class="page-header">
      <Tabs v-model="currentTab" class="max-w-full">
        <TabsList class="h-10 max-w-full justify-start overflow-x-auto">
          <TabsTrigger v-for="tab in tabs" :key="tab.name" :value="tab.name" class="px-3"
            ><component :is="tab.icon" />{{ $td(tab.name) }}</TabsTrigger
          >
        </TabsList>
      </Tabs>
      <Button @click="showAdd = true"><Plus />{{ activeTab.addLabel }}</Button>
    </div>

    <transition name="tab">
      <component :is="activeTab.component" />
    </transition>

    <AddItemDialog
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
import { Key, Plus, Store, Users } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TableColumn } from "@/types/table";
import { useOwner } from "@/stores/Owner";
import AddItemDialog from "@/components/Block/AddItemDialog.vue";
import type { FormField, FormValue } from "@/components/Block/AddItemDialog.vue";
import TabRolePermission from "./components/Tabs/TabRolePermission.vue";
import TabUsers from "./components/Tabs/TabUsers.vue";
import TabStores from "./components/Tabs/TabStores.vue";
import { tr, trData } from "@/i18n";

const storeOwner = useOwner();

// Права роли — те же ключи, что колонки-чекбоксы во вкладке ролей
const permissionKeys = ["arrival", "calculation", "orders", "can_write_orders", "can_delete_orders", "defective", "materials", "warehouse", "docs_dev"];
const labelOf = (columns: TableColumn[], name: string) => columns.find((c) => c.name === name)?.label ?? name;
const text = (v: FormValue | undefined) => String(v ?? "").trim();

const showAdd = ref(false);

const tabs = computed(() => [
  {
    name: "Роли и разрешения",
    icon: Key,
    component: TabRolePermission,
    addLabel: tr("Добавить роль"),
    fields: [
      {
        name: "name",
        label: labelOf(storeOwner.columnRols, "name"),
        type: "text",
      },
      ...permissionKeys.map((key) => ({
        name: key,
        label: labelOf(storeOwner.columnRols, key),
        type: "checkbox",
      })),
    ] as FormField[],
    required: ["name"],
    save: (data: Record<string, FormValue>) =>
      storeOwner.createRole({
        name: text(data.name),
        permissionIds: permissionKeys.filter((key) => data[key]),
      }),
  },
  {
    name: "Магазины",
    icon: Store,
    component: TabStores,
    addLabel: tr("Добавить магазин"),
    fields: [
      {
        name: "name",
        label: labelOf(storeOwner.columnStores, "name"),
        type: "text",
      },
      {
        name: "phone",
        label: labelOf(storeOwner.columnStores, "phone"),
        type: "text",
      },
    ] as FormField[],
    required: ["name"],
    save: (data: Record<string, FormValue>) => storeOwner.createStore({ name: text(data.name), phone: text(data.phone) }),
  },
  {
    name: "Пользователи",
    icon: Users,
    component: TabUsers,
    addLabel: tr("Добавить пользователя"),
    fields: [
      {
        name: "name",
        label: labelOf(storeOwner.columnsUser, "name"),
        type: "text",
      },
      {
        name: "password",
        label: labelOf(storeOwner.columnsUser, "password"),
        type: "password",
      },
      {
        name: "address",
        label: labelOf(storeOwner.columnsUser, "address"),
        type: "select",
        options: storeOwner.storeOptions.map((s) => ({
          label: trData(s.name) ?? "",
          value: s.name,
        })),
      },
      {
        name: "roleId",
        label: labelOf(storeOwner.columnsUser, "role"),
        type: "select",
        options: storeOwner.optionsRole.map((r) => ({
          label: r.name ?? "",
          value: r.id,
        })),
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
// currentTab меняют только вкладки по именам из tabs — вкладка всегда находится
const activeTab = computed(() => tabs.value.find((tab) => tab.name === currentTab.value)!);

onMounted(async () => {
  await storeOwner.getAllUsers();
  await storeOwner.getAllRows();
  await storeOwner.getAllStores();
});
</script>
