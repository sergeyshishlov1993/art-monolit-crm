<script setup lang="ts">
import PhoneLinks from "@/components/base/PhoneLinks.vue";
import SiteThumb from "@/components/base/SiteThumb.vue";
import { ref, reactive, computed, onMounted, onUnmounted, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { toast } from "vue-sonner";
import {
  CalendarDays,
  Discount,
  FileDown,
  Globe,
  Hashtag,
  Loader2,
  MapPoint,
  Notes,
  Phone,
  Save,
  Store,
  Tag,
  User,
  Users,
  Wallet,
  X,
} from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import OrderPayments from "@/components/Block/Order/OrderPayments.vue";
import ClientLinkButton from "@/components/Block/Order/ClientLinkButton.vue";
import DocumentButton from "@/components/Block/Order/DocumentButton.vue";
import WorkshopOrderButton from "@/components/Block/Order/WorkshopOrderButton.vue";
import OrderLog from "@/components/Block/Order/OrderLog.vue";
import FormSection from "@/components/Block/Form/FormSection.vue";
import FormField from "@/components/Block/Form/FormField.vue";
import SummaryCard from "@/components/Block/Form/SummaryCard.vue";
import OrderFormSkeleton from "@/components/Block/Form/OrderFormSkeleton.vue";
import OrderTabs from "@/components/Block/Tabs/OrderTabs.vue";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { OrderWithRelations, PaymentState } from "@/types/api";
import { useOrders } from "@/stores/Orders";
import { usePreOrders } from "@/stores/PreOrders";
import { useUserStore } from "@/stores/User";
import { usePermissionStore } from "@/stores/PermissionStore";
import { toNumber } from "@/utils/money";

import TabDead from "@/components/Block/Tabs/TabDead.vue";
import TabMaterials from "@/components/Block/Tabs/TabMaterials.vue";
import TabTypeWork from "@/components/Block/Tabs/TabTypeWork.vue";
import TabServices from "@/components/Block/Tabs/TabServices.vue";
import TabPhotos from "@/components/Block/Tabs/TabPhotos/index.vue";
import TabPhoto from "@/components/Block/Tabs/TabPhotos/components/TabPhoto.vue";
import TabPreliminaryMockup from "@/components/Block/Tabs/TabPreliminaryMockup.vue";
import { hasPreliminaryMockup } from "@/services/mockupDrafts";

const route = useRoute();
const router = useRouter();
const store = useOrders();
const storePreOrder = usePreOrders();
const userStore = useUserStore();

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
  rowsPhotos: { carvings: [], artistic: [], mockups: [], installed: [] },
});

const order = ref<Partial<OrderWithRelations>>({});
const orderNumber = ref<string>();
const selectedSource = ref<string | null>("Магазин");
const source = ["Google", "Facebook", "Instagram", "Рекомендация", "Магазин", "Сайт"];

const baseTabs = [{ name: "Умерший" }, { name: "Материалы" }, { name: "Виды работ" }, { name: "Услуги" }, { name: "Фото" }, { name: "Макет" }];

import { useOrderManagement } from "./composables/useOrderManagement";
import type { CreateOrderDataTable } from "./composables/useOrderManagement";
import { useCalcTotalPrice } from "./composables/useCalcTotalPrice";
import { useTableManagement } from "./composables/useTableManagement";
import { usePDFGenerator } from "./composables/usePDFGenerator";
import { maskPhone, phoneRegex, useFormRules } from "./composables/useFormRules";
import { tr } from "@/i18n";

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

const { addItem, removeItem, updateInput, createCell, addSelectedValue, saveState } = useTableManagement(
  dataTable,
  calcTotalPrice,
  calcFinalPrice,
);

const { addMovedOrder, saveOrder, isProcessing, movedId, movedVariants, isOrderCreated, sortPhotos, addPhoto } = useOrderManagement(
  dataTable,
  store,
  selectedSource,
  userStore,
  totalPrice,
  finalPrice,
  prepayment,
  sale,
  route,
  router,
);

const isLoading = ref(isOrderCreated.value || !!movedId);

// Вкладка «Предварительный макет» — только у заказа из просчёта (переносим сейчас или перенесли раньше),
// где менеджер собрал макет. Новый заказ без просчёта её не видит.
const preOrderOf = computed(() => order.value.preOrderId ?? movedId);
const variantsOfOrder = computed(() => (order.value.preOrderId ? order.value.variants : movedVariants));
const hasPreliminary = ref(false);
watch(preOrderOf, async (id) => (hasPreliminary.value = await hasPreliminaryMockup(id, variantsOfOrder.value)), { immediate: true });
const tabs = computed(() => [...baseTabs, ...(hasPreliminary.value ? [{ name: "Предварительный макет" }] : [])]);

const { generatePDF } = usePDFGenerator(
  dataTable,
  totalPrice,
  prepayment,
  sale,
  finalPrice,
  orderNumber,
);

const canWriteOrders = usePermissionStore().hasPermission("can_write_orders");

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
    case "Макет":
      return TabPhoto;
    case "Предварительный макет":
      return TabPreliminaryMockup;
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
    case "Макет":
      return { type: "mockups", rows: dataTable.rowsPhotos.mockups, canWrite: canWriteOrders };
    case "Предварительный макет":
      return { preOrderId: preOrderOf.value, variants: variantsOfOrder.value };
    default:
      return {};
  }
});

// Правила полей (как были у q-input)
const filled = (val?: string | null) => !!val && val.length > 0;
// Убрали день установки — время без него не нужно
watch(() => dataTable.customer.installDate, (day) => { if (!day) dataTable.customer.installTime = null; });

const { error, touch, validate } = useFormRules({
  installTime: () => !dataTable.customer.installDate || !!dataTable.customer.installTime || tr("Укажите время установки"),
  name: () => filled(dataTable.customer.name) || tr("Введите название"),
  first_name: () => filled(dataTable.customer.first_name) || tr("Введите имя"),
  second_name: () => filled(dataTable.customer.second_name) || tr("Введите фамилию"),
  phone: () =>
    (!filled(dataTable.customer.phone) && tr("Введите номер телефона")) ||
    phoneRegex.test(dataTable.customer.phone ?? "") ||
    tr("Неверный формат номера"),
  address: () => filled(dataTable.customer.address) || tr("Введите адрес"),
  comment: () =>
    (!filled(dataTable.customer.comment) && tr("Введите комментарий к заказу")) ||
    (dataTable.customer.comment ?? "").length >= 3 ||
    tr("Минимум 3 символа"),
});
const onPhoneInput = (event: Event) => {
  const input = event.target as HTMLInputElement;
  input.value = maskPhone(input.value);
  dataTable.customer.phone = input.value;
};

// Подсветить незаполненные поля, затем обычная проверка и сохранение (как q-form validate().then(saveOrder): сохраняет в любом случае,
// свою проверку делает saveOrder). onSave зовут кнопка и Ctrl+S на странице.
const onSave = () => {
  if (isLoading.value) return;
  validate();
  return saveOrder();
};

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

  try {
    if (isOrderCreated.value) {
      await distributeData();
      return;
    }

    const savedData = store.getSavedDraft();
    if (savedData && (savedData.preOrderId ?? null) === movedId && String(savedData.customer.variants ?? "") === String(movedVariants ?? "")) {
      dataTable.customer = savedData.customer;
      dataTable.rowsDead = savedData.rowsDead ?? dataTable.rowsDead;
      dataTable.rowsMaterials = savedData.rowsMaterials ?? dataTable.rowsMaterials;
      dataTable.rowsServices = savedData.rowsServices ?? dataTable.rowsServices;
      dataTable.rowsWorks = savedData.rowsWorks ?? dataTable.rowsWorks;
      if (savedData.rowsPhotos.carvings && savedData.rowsPhotos.artistic) {
        dataTable.rowsPhotos = {
          carvings: savedData.rowsPhotos.carvings,
          artistic: savedData.rowsPhotos.artistic,
          mockups: savedData.rowsPhotos.mockups ?? [],
          installed: savedData.rowsPhotos.installed ?? [],
        };
      }
      if (savedData.source !== undefined) selectedSource.value = savedData.source;
      prepayment.value = toNumber(savedData.prepayment);
      sale.value = toNumber(savedData.sale);
      calcTotalPrice();
      toast.success(tr("Черновик заказа восстановлен"), { duration: 2000 });
    } else if (movedId) {
      addMovedOrder(await storePreOrder.fetchPreOrder(movedId));
      calcTotalPrice();
    }
  } catch (error) {
    console.error("Ошибка загрузки формы заказа:", error);
    await router.replace(movedId ? "/calculate" : "/orders");
  } finally {
    isLoading.value = false;
  }
});

// У сохранённого заказа «оплачено» = сумма оплат (меняется только оплатами), у нового — предоплата из поля.
function onPayments(state: PaymentState) {
  Object.assign(order.value, state);
  prepayment.value = toNumber(state.prepayment);
  calcFinalPrice();
}

function changeTab(name: string) {
  currentTab.value = name;
}

async function distributeData() {
  await store.getOrdersById(route.query.id as string); // id в URL — одна строка

  order.value = store.oneOrder;
  if (order.value.archivedAt) {
    await router.replace({ name: "readOrder", query: { id: order.value.id } });
    return;
  }
  // расхождение с бэком: pay/prepayment/sale с бэка — строки, а ref числовой; кладутся как есть
  finalPrice.value = order.value.pay as unknown as number;
  prepayment.value = order.value.prepayment as unknown as number;
  sale.value = order.value.sale as unknown as number;
  totalPrice.value = +order.value.totalPrice!; // null с бэка даёт 0, как и раньше
  // «Итого» пересчитывается из суммы, скидки и предоплаты: в сохранённом pay бывает устаревшее значение
  calcFinalPrice();
  orderNumber.value = order.value.order_number;
  selectedSource.value = order.value.source ?? null;

  const { address, comment, first_name, second_name, name, phone, isPublic, siteUrl, readyDate, installDate, installTime, burialCemetery, burialSection, burialRow, burialPlot } = order.value;
  dataTable.customer = {
    address,
    comment,
    first_name,
    second_name,
    name,
    phone,
    isPublic,
    siteUrl,
    readyDate,
    installDate,
    installTime,
    burialCemetery,
    burialSection,
    burialRow,
    burialPlot,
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
  <div class="page">
    <div class="page-header">
      <div class="min-w-0">
        <h2 class="text-xl font-semibold tracking-tight">
          {{ orderNumber ? $t("Заказ №") + String(orderNumber).toUpperCase() : $t("Новый заказ") }}
        </h2>
        <p v-if="dataTable.customer.name" class="text-muted-foreground truncate text-sm">{{ dataTable.customer.name }}</p>
      </div>
    </div>

    <OrderFormSkeleton v-if="isLoading" />

    <div v-else class="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div class="flex min-w-0 flex-col gap-5">
        <FormSection :icon="Tag" :title="$t('Название продукта')">
          <FormField id="order-name" :label="$t('Название')" :icon="Tag" :error="error('name')">
            <Input
              id="order-name"
              v-model="dataTable.customer.name as string"
              :aria-invalid="!!error('name') || undefined"
              @blur="touch('name')"
            />
          </FormField>
        </FormSection>

        <FormSection>
          <OrderTabs :tabs="tabs" :model-value="currentTab" class="mb-4" @update:model-value="changeTab" />

          <transition name="tab">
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
                @upload="addPhoto"
                @updateRows="saveState"
              />
            </keep-alive>
          </transition>
        </FormSection>

        <FormSection :icon="Users" :title="$t('Заказчик')">
          <template #aside><PhoneLinks :phone="dataTable.customer.phone" class="sm:ml-auto" /></template>
          <div class="grid grid-cols-1 gap-x-4 gap-y-[18px] sm:grid-cols-2 lg:grid-cols-3">
            <FormField id="order-first-name" :label="$t('Имя заказчика')" :icon="User" :error="error('first_name')">
              <Input
                id="order-first-name"
                v-model="dataTable.customer.first_name as string"
                :aria-invalid="!!error('first_name') || undefined"
                @blur="touch('first_name')"
              />
            </FormField>
            <FormField id="order-second-name" :label="$t('Фамилия заказчика')" :icon="User" :error="error('second_name')">
              <Input
                id="order-second-name"
                v-model="dataTable.customer.second_name as string"
                :aria-invalid="!!error('second_name') || undefined"
                @blur="touch('second_name')"
              />
            </FormField>
            <FormField id="order-phone" :label="$t('Номер телефона *')" :icon="Phone" :error="error('phone')">
              <!-- Нативное поле (вид как у Input): маска переписывает значение прямо в input -->
              <input
                id="order-phone"
                :value="dataTable.customer.phone ?? ''"
                type="tel"
                class="native-input"
                placeholder="+380(__)-___-__-__"
                :aria-invalid="!!error('phone') || undefined"
                @input="onPhoneInput"
                @blur="touch('phone')"
              />
            </FormField>
            <FormField id="order-source" :label="$t('Источник')" :icon="Store">
              <Select v-model="selectedSource">
                <SelectTrigger id="order-source" class="w-full"><SelectValue :placeholder="$t('Выберите источник')" /></SelectTrigger>
                <SelectContent>
                  <SelectItem v-if="selectedSource && !source.includes(selectedSource)" :value="selectedSource">{{ $td(selectedSource) }}</SelectItem>
                  <SelectItem v-for="opt in source" :key="opt" :value="opt">{{ $td(opt) }}</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField
              id="order-address"
              :label="$t('Адрес доставки')"
              :icon="MapPoint"
              :error="error('address')"
              class="sm:col-span-2"
            >
              <Input
                id="order-address"
                v-model="dataTable.customer.address as string"
                :aria-invalid="!!error('address') || undefined"
                @blur="touch('address')"
              />
            </FormField>
            <FormField id="order-site-url" :label="$t('Памятник на сайте')" :icon="Globe" class="sm:col-span-2 lg:col-span-3">
              <Input
                id="order-site-url"
                v-model="dataTable.customer.siteUrl as string"
                type="url"
                maxlength="500"
                :placeholder="$t('https://art-monolit.com.ua/… — клиент увидит кнопку на своей странице')"
              />
              <SiteThumb :url="dataTable.customer.siteUrl as string" size="md" class="mt-2" />
            </FormField>
            <FormField
              id="order-comment"
              :label="$t('Примечание')"
              :icon="Notes"
              :error="error('comment')"
              class="sm:col-span-2 lg:col-span-3"
            >
              <Textarea
                id="order-comment"
                v-model="dataTable.customer.comment as string"
                class="min-h-24"
                :aria-invalid="!!error('comment') || undefined"
                @blur="touch('comment')"
              />
            </FormField>
          </div>
        </FormSection>

        <FormSection :icon="MapPoint" :title="$t('Место захоронения')">
          <div class="grid grid-cols-1 gap-x-4 gap-y-[18px] sm:grid-cols-3">
            <FormField id="order-burial-cemetery" :label="$t('Кладбище')" :icon="MapPoint" class="sm:col-span-3">
              <Input id="order-burial-cemetery" v-model="dataTable.customer.burialCemetery as string" maxlength="255" :placeholder="$t('Необязательно')" />
            </FormField>
            <FormField id="order-burial-section" :label="$t('Участок')" :icon="Hashtag">
              <Input id="order-burial-section" v-model="dataTable.customer.burialSection as string" maxlength="255" />
            </FormField>
            <FormField id="order-burial-row" :label="$t('Линия')" :icon="Hashtag">
              <Input id="order-burial-row" v-model="dataTable.customer.burialRow as string" maxlength="255" />
            </FormField>
            <FormField id="order-burial-plot" :label="$t('Место')" :icon="Hashtag">
              <Input id="order-burial-plot" v-model="dataTable.customer.burialPlot as string" maxlength="255" />
            </FormField>
          </div>
        </FormSection>

        <FormSection :icon="CalendarDays" :title="$t('Сроки')">
          <div class="grid grid-cols-1 gap-x-4 gap-y-[18px] sm:grid-cols-3">
            <FormField id="order-ready-date" :label="$t('Готовность')" :icon="CalendarDays">
              <Input id="order-ready-date" v-model="dataTable.customer.readyDate as string" type="date" class="dark:[color-scheme:dark]" />
            </FormField>
            <FormField id="order-install-date" :label="$t('Установка')" :icon="CalendarDays">
              <Input id="order-install-date" v-model="dataTable.customer.installDate as string" type="date" class="dark:[color-scheme:dark]" />
            </FormField>
            <FormField id="order-install-time" :label="$t('Время установки')" :icon="CalendarDays" :error="error('installTime')">
              <Input
                id="order-install-time"
                v-model="dataTable.customer.installTime as string"
                type="time"
                class="dark:[color-scheme:dark]"
                :disabled="!dataTable.customer.installDate"
                :aria-invalid="!!error('installTime') || undefined"
                @blur="touch('installTime')"
              />
            </FormField>
          </div>
        </FormSection>

        <OrderLog v-if="order.id" :order-id="order.id" />
      </div>

      <SummaryCard :total="formatFinalPrice">
        <div class="summary-row">
          <span class="text-muted-foreground flex items-center gap-2"><Wallet class="size-4" />{{ $t("Сумма") }}</span>
          <span class="font-medium tabular-nums">{{ formatTotalPrice }} ₴</span>
        </div>
        <div class="summary-row">
          <label for="order-sale" class="text-muted-foreground flex items-center gap-2"
            ><Discount class="size-4" />{{ $t("Скидка") }}</label
          >
          <div class="text-destructive flex items-center gap-1.5">
            −<input
              id="order-sale"
              placeholder="0"
              v-numeric
              class="input-price"
              :value="formatSale"
              @input="(event) => calcFinalPrice(event as unknown as Event & { target: HTMLInputElement }, 'sale')"
            />₴
          </div>
        </div>
        <div v-if="order.id" class="summary-row">
          <span class="text-muted-foreground flex items-center gap-2"><Wallet class="size-4" />{{ $t("Оплачено") }}</span>
          <span class="font-medium tabular-nums">{{ formattedPrepayment || 0 }} ₴</span>
        </div>
        <OrderPayments
          v-if="order.id"
          :order-id="order.id"
          :payments="order.OrderPayments ?? []"
          :left="Number(order.pay ?? 0)"
          :paid-at="order.paidAt"
          :readonly="order.status === 'cancelled'"
          class="border-t pt-3"
          @change="onPayments"
        />
        <div v-else class="summary-row">
          <label for="order-prepayment" class="text-muted-foreground flex items-center gap-2"
            ><Wallet class="size-4" />{{ $t("Предоплата") }}</label
          >
          <div class="flex items-center gap-1.5">
            <input
              id="order-prepayment"
              placeholder="0"
              v-numeric
              class="input-price"
              :value="formattedPrepayment"
              @input="(event) => calcFinalPrice(event as unknown as Event & { target: HTMLInputElement }, 'prepayment')"
            />₴
          </div>
        </div>

        <template #actions>
          <Button class="w-full" :disabled="isProcessing" @click="onSave">
            <Loader2 v-if="isProcessing" class="animate-spin" /><Save v-else />{{ $t("Сохранить") }}
          </Button>
          <Button variant="outline" class="w-full" @click="generatePDF"><FileDown />PDF</Button>
          <WorkshopOrderButton v-if="order.id" :order-id="order.id" class="w-full" />
          <div v-if="order.id" class="grid grid-cols-2 gap-2">
            <DocumentButton kind="invoice" :order-id="order.id" />
            <DocumentButton kind="act" :order-id="order.id" />
          </div>
          <ClientLinkButton v-if="order.id" :order-id="order.id" />
          <Button variant="ghost" class="w-full" @click="onCancel"><X class="size-5" />{{ $t("Отменить") }}</Button>
        </template>
      </SummaryCard>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@import "./editor.scss";
</style>
