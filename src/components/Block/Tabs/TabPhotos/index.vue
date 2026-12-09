<script setup>
import { ref, computed } from "vue";
import { usePermissionStore } from "@/stores/PermissionStore";
import TabPhoto from "./components/TabPhoto.vue";

const props = defineProps({
  rows: Array,
});
const emit = defineEmits(["updateParents"]);

const permissionStore = usePermissionStore();

const canWrite = permissionStore.hasPermission("can_write_orders");

const tabTypes = { "Резные работы": "carvings", "Художественые работы": "artistic" };
const activeTabProps = computed(() => {
  const type = tabTypes[currentTab.value];
  return { type, rows: props.rows[type], canWrite };
});

const currentTab = ref("Резные работы");
const tabs = [{ name: "Резные работы" }, { name: "Художественые работы" }];

function changeTab(name) {
  currentTab.value = name;
}

function addPhoto(item, type) {
  emit("updateParents", item, type);
}
</script>

<template>
  <q-tabs
    :model-value="currentTab"
    @update:model-value="changeTab"
    dense
    no-caps
    align="left"
    active-color="primary"
    indicator-color="primary"
    class="tabs text-muted"
  >
    <q-tab v-for="tab in tabs" :key="tab.name" :name="tab.name" :label="tab.name" />
  </q-tabs>

  <keep-alive>
    <TabPhoto :key="activeTabProps.type" v-bind="activeTabProps" @upload="addPhoto" />
  </keep-alive>
</template>

<style lang="scss" scoped>
.tabs {
  margin-bottom: 16px;
  border-bottom: 1px solid var(--border);
}
</style>
