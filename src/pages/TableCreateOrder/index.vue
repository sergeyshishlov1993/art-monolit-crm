<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useQuasar } from "quasar";
import type { QForm } from "quasar";
import type { OrderWithRelations } from "@/types/api";
import { useOrders } from "@/stores/Orders";
import { usePreOrders } from "@/stores/PreOrders";
import { useUserStore } from "@/stores/User";

import TabDead from "@/components/Block/Tabs/TabDead.vue";
import TabMaterials from "@/components/Block/Tabs/TabMaterials.vue";
import TabTypeWork from "@/components/Block/Tabs/TabTypeWork.vue";
import TabServices from "@/components/Block/Tabs/TabServices.vue";
import TabPhotos from "@/components/Block/Tabs/TabPhotos/index.vue";

const $q = useQuasar();
const route = useRoute();
const router = useRouter();
const store = useOrders();
const storePreOrder = usePreOrders();
const userStore = useUserStore();

const accountNumber = ref(route.query.accountNumber);
const currentTab = ref("Умерший");

const dataTable = reactive<CreateOrderDataTable>({
  customer: {
    name: "",
    first_name: "",
    second_name: "",
    phone: "",
    address: "",
    comment: "",
    status: "new",
    isPublic: false,
  },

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

const isPublic = ref(false);
const order = ref<Partial<OrderWithRelations>>({});
const orderNumber = ref<string>();
const selectedSource = ref("Магазин");
const source = ["Google", "Facebook", "Instagram", "Рекомендация", "Магазин"];

const tabs = [
  { name: "Умерший" },
  { name: "Материалы" },
  { name: "Виды работ" },
  { name: "Услуги" },
  { name: "Фото" },
];

import { useOrderManagement } from "./composables/useOrderManagement";
import type { CreateOrderDataTable } from "./composables/useOrderManagement";
import { useCalcTotalPrice } from "./composables/useCalcTotalPrice";
import { useTableManagement } from "./composables/useTableManagement";
import { usePDFGenerator } from "./composables/usePDFGenerator";
import { useValidationOrder } from "./composables/useValidationOrder";

// баг, рантайм не меняем: передаётся customer вместо dataTable
const { isValid } = useValidationOrder(dataTable.customer as unknown as CreateOrderDataTable);

const {
  calcFinalPrice,
  calcTotalPrice,
  formatFinalPrice,
  formattedPrepayment,
  formatSale,
  formatTotalPrice,
  totalPrice,
  finalPrice,
  sale,
  prepayment,
} = useCalcTotalPrice(dataTable);
// в шаблоне событие input скидки/предоплаты приводится к Event с target: HTMLInputElement — обработчик висит на <input>

const {
  addItem,
  removeItem,
  updateInput,
  createCell,
  addSelectedValue,
  saveState,
} = useTableManagement(dataTable, calcTotalPrice, calcFinalPrice);

const {
  addMovedOrder,
  saveOrder,
  isProcessing,
  isMoved,
  isOrderCreated,
  sortPhotos,
  addPhoto,
} = useOrderManagement(
  dataTable,
  store,
  $q,
  selectedSource,
  userStore,
  totalPrice,
  finalPrice,
  prepayment,
  sale,
  route,
  router,
  // @ts-expect-error -- баг, рантайм не меняем: useOrderManagement принимает 11 аргументов, isValid и isPublic лишние
  isValid,
  isPublic
);

const { generatePDF } = usePDFGenerator(
  accountNumber,
  dataTable,
  totalPrice,
  prepayment,
  sale,
  finalPrice,
  orderNumber
);

const activeTabComponent = computed(() => {
  switch (currentTab.value) {
    case "Материалы":
      return TabMaterials;
    case "Умерший":
      return TabDead;
    case "Виды работ":
      return TabTypeWork;
    case "Услуги":
      return TabServices;
    case "Фото":
      return TabPhotos;
    default:
      return null;
  }
});
const activeTabProps = computed(() => {
  switch (currentTab.value) {
    case "Умерший":
      return { rows: dataTable.rowsDead };
    case "Материалы":
      return { rows: dataTable.rowsMaterials, isCreated: isOrderCreated.value };
    case "Виды работ":
      return { rows: dataTable.rowsWorks };
    case "Услуги":
      return { rows: dataTable.rowsServices };
    case "Фото":
      return { rows: dataTable.rowsPhotos };
    default:
      return {};
  }
});

// Подсветить незаполненные поля, затем обычная проверка и сохранение.
const form = ref<QForm | null>(null);
const onSave = () => form.value!.validate().then(saveOrder); // q-form смонтирован: onSave зовут кнопка и Ctrl+S на странице

// «Отменить» у нового заказа выбрасывает черновик (у сохранённого заказа черновика нет).
const onCancel = () => {
  if (!dataTable.customer.isPublic) {
    store.clearDraft();
    store.rows = store.rows.filter((row) => !row.isDraft);
  }
  router.push("/orders");
};

const handleSaveShortcut = (event: KeyboardEvent) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "s") {
    event.preventDefault();
    if (!isProcessing.value) onSave();
  }
};

onMounted(async () => {
  window.addEventListener("keydown", handleSaveShortcut);

  if (isOrderCreated.value) {
    await distributeData();

    store.clearDraft();
  }

  const savedData = store.getSavedDraft();
  if (!order.value.isPublic && savedData) {
    Object.assign(dataTable, savedData);

    // в черновике суммы — то, что лежало в ref (число или строка с бэка); кладутся как есть
    totalPrice.value = savedData.totalPrice as number;
    prepayment.value = savedData.prepayment as number;
    finalPrice.value = savedData.finalPrice as number;
    sale.value = savedData.sale as number;
    $q.notify({
      message: "Черновик заказа восстановлен",
      color: "positive",
      icon: "restore",
      position: "top-right",
      timeout: 2000,
    });
    return;
  }

  if (isMoved.value) {
    addMovedOrder(storePreOrder.movedPreOrders);
  }
});

if (isMoved.value) {
  addMovedOrder(storePreOrder.movedPreOrders);
}

function changeTab(name: string) {
  currentTab.value = name;
}

function selectSource(select: string) {
  selectedSource.value = select;
}

async function distributeData() {
  await store.getOrdersById(route.query.id as string); // id в URL — одна строка

  order.value = store.oneOrder;
  // расхождение с бэком: pay/prepayment/sale с бэка — строки, а ref числовой; кладутся как есть
  finalPrice.value = order.value.pay as unknown as number;
  prepayment.value = order.value.prepayment as unknown as number;
  sale.value = order.value.sale as unknown as number;
  totalPrice.value = +order.value.totalPrice!; // null с бэка даёт 0, как и раньше
  orderNumber.value = order.value.order_number;

  const { address, comment, first_name, second_name, name, phone, isPublic } =
    order.value;
  dataTable.customer = {
    address,
    comment,
    first_name,
    second_name,
    name,
    phone,
    isPublic,
  };
  // order после getOrdersById — загруженный заказ; если загрузка упала, sortPhotos падает, как и раньше
  dataTable.rowsDead = order.value.OrderDeads!;
  dataTable.rowsMaterials = order.value.OrderMaterials!;
  dataTable.rowsServices = order.value.OrderServices!;
  dataTable.rowsWorks = order.value.OrderWorks!;
  sortPhotos(order.value.OrderPhotoLinks!);
}

onUnmounted(() => {
  window.removeEventListener("keydown", handleSaveShortcut);
});
</script>

<template>
  <q-form ref="form" greedy class="page">
    <div>
      <q-breadcrumbs class="breadcrumbs" align="left">
        <template #separator>
          <q-icon name="chevron_right" />
        </template>
        <q-breadcrumbs-el to="/orders" clickable> Заказы </q-breadcrumbs-el>
        <q-breadcrumbs-el to="/create" clickable>
          Заказ {{ accountNumber }} ({{ dataTable.customer.name }})
        </q-breadcrumbs-el>
      </q-breadcrumbs>
      <h1 class="page-title">
        Заказ №{{ orderNumber ? String(orderNumber).toUpperCase() : "Новый" }}
      </h1>
    </div>

    <q-card flat class="section">
      <h2 class="section-title">Название продукта</h2>
      <q-input
        class="name-input"
        outlined
        dense
        v-model="dataTable.customer.name"
        label="Название"
        lazy-rules
        :rules="[(val) => (val && val.length > 0) || 'Введите название']"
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
          @updateParents="addPhoto"
          @updateRows="saveState"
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
          :rules="[(val) => (val && val.length > 0) || 'Введите имя']"
        ></q-input>
        <q-input
          outlined
          dense
          v-model="dataTable.customer.second_name"
          label="Фамилия заказчика"
          lazy-rules
          :rules="[(val) => (val && val.length > 0) || 'Введите фамилию']"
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
          :rules="[(val) => (val && val.length > 0) || 'Введите адрес']"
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
          :rules="[
            (val) => (val && val.length > 0) || 'Введите комментарий к заказу',
            (val) => val.length >= 3 || 'Минимум 3 символа',
          ]"
        ></q-input>
      </div>
    </q-card>

    <q-card flat class="section summary">
      <h2 class="section-title">Итого</h2>
      <div class="summary-row">
        <span class="text-muted">Общая сумма</span>
        <span>{{ formatTotalPrice }} ₴</span>
      </div>
      <div class="summary-row">
        <span class="text-muted">Скидка</span>
        <div>
          <input
            placeholder="0"
            class="input-price"
            :value="formatSale"
            @input="(event) => calcFinalPrice(event as Event & { target: HTMLInputElement }, 'sale')"
          />
          ₴
        </div>
      </div>
      <div class="summary-row">
        <span class="text-muted">Предоплата</span>
        <div>
          <input
            placeholder="0"
            class="input-price"
            :value="formattedPrepayment"
            @input="(event) => calcFinalPrice(event as Event & { target: HTMLInputElement }, 'prepayment')"
          />
          ₴
        </div>
      </div>
      <div class="summary-row summary-row--final">
        <span>Итоговая сумма</span>
        <span class="summary-total">{{ formatFinalPrice }} ₴</span>
      </div>
    </q-card>

    <div class="actions">
      <q-btn
        outline
        color="primary"
        no-caps
        label="PDF"
        icon="picture_as_pdf"
        @click="generatePDF"
      />
      <q-btn flat no-caps label="Отменить" @click="onCancel" />
      <q-btn
        :disable="isProcessing"
        unelevated
        color="primary"
       
        no-caps
        label="Сохранить"
        icon="save"
        @click="onSave"
      />
    </div>
  </q-form>
</template>

<style lang="scss" scoped>
@import "./editor.scss";
</style>
