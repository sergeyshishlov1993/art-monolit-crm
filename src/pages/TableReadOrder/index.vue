<script setup lang="ts">
import { useOrderTabs } from "./composables/useOrderTabs";
import { useOrderData } from "./composables/useOrderData";
import type { ReadOrderDataTable } from "./composables/useOrderData";
import { reactive, computed, ref, watch } from "vue";
import { hasPreliminaryMockup } from "@/services/mockupDrafts";
import FormSection from "@/components/Block/Form/FormSection.vue";
import OrderFormSkeleton from "@/components/Block/Form/OrderFormSkeleton.vue";
import OrderTabs from "@/components/Block/Tabs/OrderTabs.vue";

const dataTable = reactive<ReadOrderDataTable>({
  rowsCustomer: {}, // заполняется после загрузки заказа (sortDataOrder)
  rowsDead: [
    {
      id: crypto.randomUUID(),
      accountNumber: 1,
      deadName: "",
      deadSecondName: "",
      deadSurName: "",
      deadDateBirth: "",
      deadDateDeath: "",
    },
  ],
  rowsMaterials: [
    {
      id: crypto.randomUUID(),
      accountNumber: 1,
      name: "Выбрать",
      quantity: 1,
      price: 0,
    },
  ],

  rowsServices: [
    {
      id: crypto.randomUUID(),
      accountNumber: 1,
      name: "Выбрать",
      price: 0,
    },
  ],
  rowsWorks: [
    {
      id: crypto.randomUUID(),
      accountNumber: 1,
      name: "Выбрать",
      price: 0,
    },
  ],

  rowsPhotos: { carvings: [], artistic: [], mockups: [] },
});

const { store, loading } = useOrderData(dataTable);
const { currentTab, activeTabComponent, activeTabProps, changeTab } = useOrderTabs(
  dataTable,
  () => store.oneOrder.preOrderId,
);

// Вкладка «Предварительный макет» — только у заказа из просчёта, где менеджер собрал макет.
const hasPreliminary = ref(false);
watch(
  () => store.oneOrder.preOrderId,
  async (id) => (hasPreliminary.value = await hasPreliminaryMockup(id)),
  { immediate: true },
);

const orderNumber = computed(() => store.oneOrder.order_number?.toUpperCase() ?? "");

const tabs = computed(() => [
  { name: "Заказчик" },
  { name: "Умерший" },
  { name: "Материалы" },
  { name: "Виды работ" },
  { name: "Услуги" },
  { name: "Фото" },
  { name: "Макет" },
  ...(hasPreliminary.value ? [{ name: "Предварительный макет" }] : []),
]);
</script>

<template>
  <OrderFormSkeleton v-if="loading" view />

  <div v-else class="page">
    <div class="page-header">
      <div class="min-w-0">
        <h2 class="text-xl font-semibold tracking-tight">Заказ №{{ orderNumber }}</h2>
        <p class="text-muted-foreground truncate text-sm">
          {{ store.oneOrder.name }}
        </p>
        <p v-if="store.oneOrder.archivedAt" class="text-muted-foreground text-sm">В архиве</p>
      </div>
    </div>

    <FormSection>
      <OrderTabs :tabs="tabs" :model-value="currentTab" class="mb-4" @update:model-value="changeTab" />

      <transition name="tab">
        <keep-alive>
          <component :is="activeTabComponent" v-bind="activeTabProps" />
        </keep-alive>
      </transition>
    </FormSection>
  </div>
</template>
