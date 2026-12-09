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
        @click="activeTab.add"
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
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { useOwner } from "@/stores/Owner";
import TabRolePermission from "./components/Tabs/TabRolePermission.vue";
import TabUsers from "./components/Tabs/TabUsers.vue";
import TabStores from "./components/Tabs/TabStores.vue";

const storeOwner = useOwner();

const tabs = [
  {
    name: "Роли и разрешения",
    component: TabRolePermission,
    addLabel: "Добавить роль",
    add: () => storeOwner.addRowRole(),
  },
  {
    name: "Магазины",
    component: TabStores,
    addLabel: "Добавить магазин",
    add: () => storeOwner.addRowStores(),
  },
  {
    name: "Пользователи",
    component: TabUsers,
    addLabel: "Добавить пользователя",
    add: () => storeOwner.addRowUser(),
  },
];
const currentTab = ref("Роли и разрешения");
// currentTab меняет только q-tabs по именам из tabs — вкладка всегда находится
const activeTab = computed(() => tabs.find((tab) => tab.name === currentTab.value)!);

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
