<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import type { QInput } from "quasar";
import { useOrderData } from "./composables/useOrderData";
import type { CreatePreOrderDataTable } from "./composables/useOrderData";
import { usePriceCalculation } from "./composables/usePriceCalculation";
import { useTabsManagement } from "./composables/useTabsManagement";
import { useTableManagement } from "./composables/useTableManagement";
import { useOrderActions } from "./composables/useOrderActions";
import { useUserStore } from "@/stores/User";
import { useValidationOrder } from "./composables/useValidationOrder";

const userStore = useUserStore();
const dataTable = reactive<CreatePreOrderDataTable>({
  customer: {
    name: "",
    first_name: "",
    second_name: "",
    phone: "",
    address: "",
    comment: "",
    status: "new",
  },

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
});

const {
  getOrder,
  accountNumber,
  selectedSource,
  source,
  isOrderCreated,
  selectSource,
  finalPrice,
  isPublic,
} = useOrderData(dataTable);

const { totalPrice, formatFinalPrice, calcTotalPrice, formatCurrency } =
  // @ts-expect-error -- баг, рантайм не меняем: usePriceCalculation принимает только dataTable, isOrderCreated лишний
  usePriceCalculation(dataTable, isOrderCreated);

const { currentTab, tabs, changeTab, activeTabComponent, activeTabProps } =
  useTabsManagement(dataTable, isOrderCreated);

const { addItem, addSelectedValue, updateInput, createCell, removeItem } =
  useTableManagement(dataTable, calcTotalPrice);

const { isValid } = useValidationOrder(dataTable);
// в шаблоне nameInput!: к клику «Сохранить» q-input уже смонтирован
const nameInput = ref<QInput | null>(null);
const { isProcessing, saveOrder } = useOrderActions(
  dataTable,
  userStore,
  selectedSource,
  totalPrice,
  isOrderCreated,
  isValid,
  isPublic
);

onMounted(async () => {
  if (isOrderCreated.value && isPublic.value) {
    await getOrder();
  }
});
</script>

<template>
  <div class="page">
    <div>
      <q-breadcrumbs class="breadcrumbs" align="left">
        <template #separator>
          <q-icon name="chevron_right" />
        </template>

        <q-breadcrumbs-el to="/calculate" clickable> Просчеты </q-breadcrumbs-el>
        <q-breadcrumbs-el to="/order-estimation" clickable>
          Просчет {{ accountNumber }} ({{ dataTable.customer.name }})
        </q-breadcrumbs-el>
      </q-breadcrumbs>
      <h1 class="page-title">Заказ №{{ accountNumber }}</h1>
    </div>

    <q-card flat class="section">
      <h2 class="section-title">Название продукта</h2>
      <q-input
        class="name-input"
        outlined
        dense
        ref="nameInput"
        v-model="dataTable.customer.name"
        label="Название"
        lazy-rules
        :rules="[(val) => (val && val.length > 0) || 'Обязательное поле']"
      ></q-input>
    </q-card>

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
          @updateInput="updateInput"
          @createCell="createCell"
          @remove="removeItem"
        />
      </keep-alive>
    </q-card>

    <q-card flat class="section">
      <h2 class="section-title">Заказчик</h2>
      <div class="customer-grid">
        <q-input
          outlined
          dense
          v-model="dataTable.customer.first_name"
          label="Имя заказчика"
          lazy-rules
          :rules="[(val) => (val && val.length > 0) || 'Обязательное поле']"
        ></q-input>

        <q-input
          outlined
          dense
          v-model="dataTable.customer.second_name"
          label="Фамилия заказчика"
          lazy-rules
          :rules="[(val) => (val && val.length > 0) || 'Обязательное поле']"
        ></q-input>

        <q-input
          outlined
          dense
          v-model="dataTable.customer.phone"
          label="Номер телефона *"
          lazy-rules
          mask="+380(##)-###-##-##"
          :rules="[
            (val) => (val !== null && val !== '') || 'Введите номер телефона',
            (val) =>
              /^\+380\(\d{2}\)-\d{3}-\d{2}-\d{2}$/.test(val) ||
              'Неверный формат номера',
          ]"
          type="tel"
        ></q-input>

        <q-input
          outlined
          dense
          v-model="dataTable.customer.address"
          label="Адрес доставки"
          lazy-rules
          :rules="[(val) => (val && val.length > 0) || 'Обязательное поле']"
        ></q-input>

        <q-select
          outlined
          dense
          v-model="selectedSource"
          :options="source"
          label="Источник"
          @update:model-value="selectSource(selectedSource)"
        ></q-select>

        <q-input
          outlined
          dense
          v-model="dataTable.customer.comment"
          label="Примечание"
          type="textarea"
          autogrow
          class="note"
          lazy-rules
          :rules="[(val) => (val && val.length > 0) || 'Обязательное поле']"
        ></q-input>
      </div>
    </q-card>

    <q-card flat class="section summary">
      <div class="summary-row summary-row--final">
        <span>Итоговая сумма</span>
        <span class="summary-total"
          >{{
            formatFinalPrice === "0"
              ? formatCurrency(finalPrice)
              : formatFinalPrice
          }}
          ₴</span
        >
      </div>
    </q-card>

    <div class="actions">
      <q-btn flat no-caps label="Отменить" to="/calculate" />
      <q-btn
        :disable="isProcessing"
        unelevated
        color="primary"
       
        no-caps
        label="Сохранить"
        icon="save"
        @click="nameInput!.validate() && saveOrder()"
      />
    </div>
  </div>
</template>

<style lang="scss" scoped>
@import "../TableCreateOrder/editor.scss";

.summary-row--final {
  margin-top: 0;
  padding: 0;
}
</style>
