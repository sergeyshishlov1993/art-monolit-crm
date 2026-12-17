<script setup lang="ts">
import { useOrderTabs } from "./composables/useOrderTabs";
import { useOrderData } from "./composables/useOrderData";
import type { ReadOrderDataTable } from "./composables/useOrderData";
import { reactive, computed, ref, watch } from "vue";
import { hasPreliminaryMockup } from "@/services/mockupDrafts";
import FormSection from "@/components/Block/Form/FormSection.vue";
import OrderFormSkeleton from "@/components/Block/Form/OrderFormSkeleton.vue";
import OrderTabs from "@/components/Block/Tabs/OrderTabs.vue";
import OrderPayments from "@/components/Block/Order/OrderPayments.vue";
import ClientLinkButton from "@/components/Block/Order/ClientLinkButton.vue";
import PhoneLinks from "@/components/base/PhoneLinks.vue";
import SiteThumb from "@/components/base/SiteThumb.vue";
import DocumentButton from "@/components/Block/Order/DocumentButton.vue";
import WorkshopOrderButton from "@/components/Block/Order/WorkshopOrderButton.vue";
import OrderLog from "@/components/Block/Order/OrderLog.vue";
import { Wallet } from "@/lib/icons";
import OrderDates from "@/components/Block/Order/OrderDates.vue";
import { usePermissionStore } from "@/stores/PermissionStore";
import { dateLocale } from "@/i18n";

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

  rowsPhotos: { carvings: [], artistic: [], mockups: [], installed: [] },
});

const { store, loading } = useOrderData(dataTable);
const { currentTab, activeTabComponent, activeTabProps, changeTab } = useOrderTabs(
  dataTable,
  () => store.oneOrder.preOrderId,
  () => store.oneOrder.variants,
);

// Вкладка «Предварительный макет» — только у заказа из просчёта, где менеджер собрал макет.
const hasPreliminary = ref(false);
watch(
  () => store.oneOrder.preOrderId,
  async (id) => (hasPreliminary.value = await hasPreliminaryMockup(id, store.oneOrder.variants)),
  { immediate: true },
);

// Оплаты видны и у архивных заказов (доплата бывает после архива); вносит тот, кто может править заказы.
const canWrite = usePermissionStore().hasPermission("can_write_orders");
const money = (v?: string | null) => Number(v ?? 0).toLocaleString(dateLocale, { maximumFractionDigits: 2 });
const due = computed(() => Number(store.oneOrder.totalPrice ?? 0) - Number(store.oneOrder.sale ?? 0));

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
      <div class="flex min-w-0 items-center gap-3">
        <SiteThumb :url="store.oneOrder.siteUrl" size="md" />
        <div class="min-w-0">
        <h2 class="text-xl font-semibold tracking-tight">{{ $t("Заказ №") }}{{ orderNumber }}</h2>
        <p class="text-muted-foreground truncate text-sm">
          {{ store.oneOrder.name }}
        </p>
        <OrderDates :order="store.oneOrder" class="text-sm" />
        <PhoneLinks :phone="store.oneOrder.phone" class="mt-1.5" />
        <p v-if="store.oneOrder.archivedAt" class="text-muted-foreground text-sm">{{ $t("В архиве") }}</p>
        </div>
      </div>
      <div class="btn-row flex flex-wrap gap-2 max-sm:grid max-sm:grid-cols-2">
        <WorkshopOrderButton :order-id="store.oneOrder.id!" />
        <DocumentButton kind="invoice" :order-id="store.oneOrder.id!" />
        <DocumentButton kind="act" :order-id="store.oneOrder.id!" />
        <ClientLinkButton v-if="canWrite" :order-id="store.oneOrder.id!" class="w-auto" />
      </div>
    </div>

    <FormSection :icon="Wallet" :title="$t('Оплата')">
      <div class="grid grid-cols-1 gap-x-8 gap-y-4 text-sm lg:grid-cols-2">
        <dl class="flex flex-col gap-2">
          <div class="flex justify-between"><dt class="text-muted-foreground">{{ $t("Сумма заказа") }}</dt><dd class="tabular-nums">{{ money(String(due)) }} ₴</dd></div>
          <div class="flex justify-between"><dt class="text-muted-foreground">{{ $t("Оплачено") }}</dt><dd class="tabular-nums">{{ money(store.oneOrder.prepayment) }} ₴</dd></div>
          <div class="flex justify-between font-medium"><dt>{{ $t("Остаток") }}</dt><dd class="tabular-nums">{{ money(store.oneOrder.pay) }} ₴</dd></div>
        </dl>
        <OrderPayments
          :order-id="store.oneOrder.id!"
          :payments="store.oneOrder.OrderPayments ?? []"
          :left="Number(store.oneOrder.pay ?? 0)"
          :paid-at="store.oneOrder.paidAt"
          :readonly="!canWrite || store.oneOrder.status === 'cancelled'"
          @change="(state) => Object.assign(store.oneOrder, state)"
        />
      </div>
    </FormSection>

    <FormSection>
      <OrderTabs :tabs="tabs" :model-value="currentTab" class="mb-4" @update:model-value="changeTab" />

      <transition name="tab">
        <keep-alive>
          <component :is="activeTabComponent" v-bind="activeTabProps" />
        </keep-alive>
      </transition>
    </FormSection>

    <OrderLog :order-id="store.oneOrder.id!" />
  </div>
</template>
