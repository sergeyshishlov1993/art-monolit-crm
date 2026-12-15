<script setup lang="ts">
import { ref, computed } from "vue";
import { usePermissionStore } from "@/stores/PermissionStore";
import OrderTabs from "../OrderTabs.vue";
import TabPhoto from "./components/TabPhoto.vue";
import type { OrderFormPhoto, OrderFormPhotos } from "@/stores/Orders";
import type { PhotoType } from "@/pages/TableCreateOrder/composables/useOrderManagement";

// rows — dataTable.rowsPhotos: { carvings, artistic, installed }
const props = defineProps<{ rows?: OrderFormPhotos }>();
const emit = defineEmits<{
  updateParents: [item: OrderFormPhoto[], type: PhotoType | undefined];
}>();

const permissionStore = usePermissionStore();

const canWrite = permissionStore.hasPermission("can_write_orders");

const tabTypes: Record<string, PhotoType> = {
  "Резные работы": "carvings",
  "Художественые работы": "artistic",
  "С установки": "installed",
};
const activeTabProps = computed(() => {
  const type = tabTypes[currentTab.value];
  return { type, rows: props.rows![type], canWrite }; // rows не обязательный, как и раньше — родители передают его всегда
});

const currentTab = ref("Резные работы");
const tabs = [{ name: "Резные работы" }, { name: "Художественые работы" }, { name: "С установки" }];

function changeTab(name: string | number) {
  currentTab.value = String(name);
}

function addPhoto(item: OrderFormPhoto[], type: PhotoType | undefined) {
  emit("updateParents", item, type);
}
</script>

<template>
  <OrderTabs :tabs="tabs" :model-value="currentTab" class="mb-4" @update:model-value="changeTab" />

  <transition name="tab">
    <keep-alive>
      <TabPhoto :key="activeTabProps.type" v-bind="activeTabProps" @upload="addPhoto" />
    </keep-alive>
  </transition>
</template>
