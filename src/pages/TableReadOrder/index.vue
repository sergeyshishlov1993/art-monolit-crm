<script setup lang="ts">
import { useOrderTabs } from "./composables/useOrderTabs";
import { useOrderData } from "./composables/useOrderData";
import type { ReadOrderDataTable } from "./composables/useOrderData";
import { reactive, computed } from "vue";


const dataTable = reactive<ReadOrderDataTable>({
  rowsCustomer: [
    {
      name: "",
      first_name: "",
      second_name: "",
      phone: "",
      address: "",
      comment: "",
    },
  ],
  // @ts-expect-error -- баг, рантайм не меняем: rowsCustomer задан дважды, действует второй
  rowsCustomer: [
    {
      id: crypto.randomUUID(),
      accountNumber: 1,
      customerName: "",
      customerSecondName: "",
      customerPhone: "",
    },
  ],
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

  rowsPhotos: { carvings: [], artistic: [] },
});

const { store } = useOrderData(dataTable);
const { currentTab, activeTabComponent, activeTabProps, changeTab } =
  useOrderTabs(dataTable);

const orderNumber = computed(() => store.oneOrder.order_number?.toUpperCase() ?? "");

const tabs = [
  { name: "Заказчик" },
  { name: "Умерший" },
  { name: "Материалы" },
  { name: "Виды работ" },
  { name: "Услуги" },
  { name: "Фото" },
];
</script>

<template>
  <div class="page">
    <div>
      <q-breadcrumbs class="breadcrumbs" align="left">
        <template #separator>
          <q-icon name="chevron_right" />
        </template>

        <q-breadcrumbs-el to="/orders" clickable> Заказы </q-breadcrumbs-el>
        <q-breadcrumbs-el :label="`Заказ ${orderNumber}`" />
      </q-breadcrumbs>
      <h1 class="page-title">Заказ №{{ orderNumber }}</h1>
      <div class="text-muted">{{ store.oneOrder.name }}</div>
    </div>

    <q-card flat class="section">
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
        <component
          :is="activeTabComponent"
          v-bind="activeTabProps"
        />
      </keep-alive>
    </q-card>
  </div>
</template>

<style lang="scss" scoped>
@import "../TableCreateOrder/editor.scss";
</style>
