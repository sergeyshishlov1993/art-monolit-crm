<script setup>
import { useOrderTabs } from "./composables/useOrderTabs";
import { useOrderData } from "./composables/useOrderData";
import { reactive, ref } from "vue";
import { useRoute } from "vue-router";


const route = useRoute();
const dataTable = reactive({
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

const accountNumber = ref(route.query.accountNumber);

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
        <q-breadcrumbs-el to="/create" clickable>
          Заказ {{ accountNumber }} ({{ store.rows.name }})
        </q-breadcrumbs-el>
      </q-breadcrumbs>
      <h1 class="page-title">Заказ №{{ accountNumber }}</h1>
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
          @addItem="addItem"
          @selectValue="addSelectedValue"
        />
      </keep-alive>
    </q-card>
  </div>
</template>

<style lang="scss" scoped>
@import "../TableCreateOrder/editor.scss";
</style>
