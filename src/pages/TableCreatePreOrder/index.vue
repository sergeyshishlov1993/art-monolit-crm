<script setup lang="ts">
import PhoneLinks from "@/components/base/PhoneLinks.vue";
import SiteThumb, { siteLinkIn } from "@/components/base/SiteThumb.vue";
import { ref, reactive, onMounted, watch, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { Copy, Loader2, MapPoint, Notes, Phone, Plus, RefreshCw, Save, Store, Tag, User, Users, X } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import FormSection from "@/components/Block/Form/FormSection.vue";
import FormField from "@/components/Block/Form/FormField.vue";
import SummaryCard from "@/components/Block/Form/SummaryCard.vue";
import MonumentPicker from "@/components/Block/Mockup/MonumentPicker.vue";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import DialogHead from "@/components/base/DialogHead.vue";
import OfferButton from "@/components/Block/Offer/OfferButton.vue";
import OrderFormSkeleton from "@/components/Block/Form/OrderFormSkeleton.vue";
import OrderTabs from "@/components/Block/Tabs/OrderTabs.vue";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { maskPhone, phoneRegex, useFormRules } from "../TableCreateOrder/composables/useFormRules";
import { useOrderData } from "./composables/useOrderData";
import type { CreatePreOrderDataTable } from "./composables/useOrderData";
import { usePriceCalculation } from "./composables/usePriceCalculation";
import { useTabsManagement } from "./composables/useTabsManagement";
import { emptyRows, useVariants } from "./composables/useVariants";
import { useTableManagement } from "./composables/useTableManagement";
import { useOrderActions } from "./composables/useOrderActions";
import { useUserStore } from "@/stores/User";
import { usePreOrders } from "@/stores/PreOrders";
import { confirmDelete } from "@/services/confirm";
import { formatUAH } from "@/utils/money";
import type { SiteProduct } from "@/utils/mockup";
import { variantsOf } from "@/utils/variants";
import { useValidationOrder } from "./composables/useValidationOrder";
import type { SiteLeadAttribution } from "@/stores/PreOrders";
import { tr } from "@/i18n";

const userStore = useUserStore();
const preOrdersStore = usePreOrders();
const route = useRoute();
const router = useRouter();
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
  ...emptyRows(),
});

const { getOrder, order, selectedSource, source, isOrderCreated } = useOrderData(dataTable);
// Постоянный номер просчёта, тот же, что в списке
const number = computed(() => (isOrderCreated.value ? order.value.number : undefined));

// Открыт существующий просчёт — до загрузки вместо формы скелетон
const isLoading = ref(isOrderCreated.value);
const leadError = ref("");
const isLeadLoading = ref(false);
const siteLeadId = ref("");
const siteAttribution = ref<SiteLeadAttribution | null>(null);
// Памятник просчёта: из заявки, выбранный с сайта или загруженный. Хранится вместе с данными заявки.
const product = computed(() => siteAttribution.value?.product);
const setProduct = (value: SiteProduct | null) => (siteAttribution.value = { ...siteAttribution.value, product: value });
const picking = ref(false);
const onPick = (value: SiteProduct) => {
  setProduct(value);
  picking.value = false;
};
const attributionFields = (value: SiteLeadAttribution | null) => {
  if (!value) return [];
  const city = value.city?.toLowerCase();
  return [
    ["Місто", city === "cherkasy" ? tr("Черкаси") : city === "zaporizhzhia" ? "Запоріжжя" : value.city],
    ["UTM source", value.utmSource],
    ["UTM medium", value.utmMedium],
    ["UTM campaign", value.utmCampaign],
    ["UTM content", value.utmContent],
    ["Сторінка", value.entryPath],
  ].filter(([, field]) => !!field) as [string, string][];
};

const { formatFinalPrice, calcTotalPrice } = usePriceCalculation(dataTable);
const variants = useVariants(dataTable, calcTotalPrice);
const { active: activeVariant, items: variantItems, canAdd: canAddVariant, names: variantNames } = variants;
const removeVariant = (n: number, label: string) =>
  confirmDelete(tr("Убрать «{0}» ? После «Сохранить» его строки, ИИ-фото и макеты удалятся, вернуть их будет нельзя.", [label]), () => variants.remove(n));

// Макеты, отмеченные на удаление: до «Сохранить» их можно вернуть.
const removedMockups = ref<string[]>([]);
const toggleMockup = (id: string) =>
  (removedMockups.value = removedMockups.value.includes(id) ? removedMockups.value.filter((x) => x !== id) : [...removedMockups.value, id]);

const { currentTab, tabs, changeTab, activeTabComponent, activeTabProps } = useTabsManagement(
  dataTable,
  isOrderCreated,
  computed(() => !isProcessing.value),
  activeVariant,
  removedMockups,
  product,
);

const { addItem, addSelectedValue, updateInput, createCell, removeItem } = useTableManagement(
  dataTable,
  calcTotalPrice,
);

const { isValid } = useValidationOrder(dataTable);
// Правила полей (как были у q-input)
const filled = (val?: string | null) => (!!val && val.length > 0) || tr("Обязательное поле");
const { error, touch, validate } = useFormRules({
  name: () => filled(dataTable.customer.name),
  first_name: () => filled(dataTable.customer.first_name),
  second_name: () => filled(dataTable.customer.second_name),
  phone: () =>
    (!dataTable.customer.phone && tr("Введите номер телефона")) ||
    phoneRegex.test(dataTable.customer.phone ?? "") ||
    tr("Неверный формат номера"),
  address: () => filled(dataTable.customer.address),
  comment: () => filled(dataTable.customer.comment),
});
const onPhoneInput = (event: Event) => {
  const input = event.target as HTMLInputElement;
  input.value = maskPhone(input.value);
  dataTable.customer.phone = input.value;
};
const { isProcessing, saveOrder } = useOrderActions(
  dataTable,
  userStore,
  selectedSource,
  variants,
  removedMockups,
  isOrderCreated,
  isValid,
  product,
);

// Как раньше: перед сохранением проверяется только название
const onSave = () => validate(["name"]) && saveOrder();
const onBuildMockup = (draft?: string) => validate(["name"]) && saveOrder({ openConstructor: true, draft });

const loadCurrentRoute = async () => {
  const path = route.fullPath;
  siteAttribution.value = null;
  leadError.value = "";
  isLeadLoading.value = false;
  siteLeadId.value = "";
  isOrderCreated.value = route.query.isCreated === "false";
  isLoading.value = isOrderCreated.value || typeof route.query.siteLeadId === "string";
  const leadId = route.query.siteLeadId;
  if (leadId !== undefined && (typeof leadId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(leadId))) {
    siteLeadId.value = "invalid";
    leadError.value = tr("Ссылка на заявку с сайта имеет неверный формат.");
    isLoading.value = false;
    return;
  }
  if (typeof leadId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(leadId)) {
    siteLeadId.value = leadId;
    isLeadLoading.value = true;
    try {
      const result = await preOrdersStore.fetchSiteLead(leadId);
      if (route.fullPath !== path) return;
      if (result.preOrderId) {
        await router.replace({ name: "calculate-create", query: { id: result.preOrderId, isCreated: "false" } });
        return;
      }
      if (!result.lead) throw new Error(tr("Заявка не найдена или уже недоступна."));
      dataTable.customer.first_name = result.lead.firstName ?? "";
      dataTable.customer.second_name = result.lead.lastName ?? "";
      dataTable.customer.phone = result.lead.phone ?? "";
      dataTable.customer.name = result.lead.productTitle ?? "";
      dataTable.customer.comment = [result.lead.comment?.trim(), result.lead.productUrl && tr("Ссылка на товар: {0}", [result.lead.productUrl])].filter(Boolean).join("\n\n");
      selectedSource.value = "Сайт";
      siteAttribution.value = result.lead;
    } catch (error) {
      if (route.fullPath === path) {
        leadError.value = tr("Не удалось загрузить заявку с сайта. Обновите страницу или откройте заявку повторно.");
        console.error("Не удалось загрузить заявку сайта:", error);
      }
    } finally {
      if (route.fullPath === path) {
        isLeadLoading.value = false;
        isLoading.value = false;
      }
    }
    return;
  }

  // открыт существующий просчёт (черновик или уже перенесённый в заказ)
  if (isOrderCreated.value) {
    try {
      removedMockups.value = [];
      await getOrder();
      if ("id" in order.value) {
        const { PreOrderMaterials: rowsMaterials, PreOrderServices: rowsServices, PreOrderWorks: rowsWorks } = order.value;
        variants.load(variantsOf(order.value), { rowsMaterials, rowsServices, rowsWorks }, Number(route.query.variant), order.value.variantNames);
      }
      siteAttribution.value = "siteLeadAttribution" in order.value ? order.value.siteLeadAttribution ?? null : null;
    } finally {
      isLoading.value = false;
    }
  }
};

watch(() => route.fullPath, loadCurrentRoute);
onMounted(loadCurrentRoute);
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div class="min-w-0">
        <h2 class="text-xl font-semibold tracking-tight">{{ number ? $t("Просчёт №{0}", [number]) : isOrderCreated ? $t("Просчёт") : $t("Новый просчёт") }}</h2>
        <p class="text-muted-foreground truncate text-sm">
          {{ $t("Просчет") }} {{ number || (isOrderCreated ? "" : $t("новый"))
          }}<template v-if="dataTable.customer.name"> · {{ dataTable.customer.name }}</template>
        </p>
      </div>
    </div>

    <section v-if="attributionFields(siteAttribution).length" class="mb-5 rounded-lg border bg-muted/20 p-3" :aria-label="$t('Источник заявки с сайта')">
      <h3 class="mb-2 text-sm font-medium">{{ $t("Источник заявки с сайта") }}</h3>
      <div class="flex gap-3">
        <SiteThumb :image-url="siteAttribution?.product?.imageUrl" :title="siteAttribution?.product?.name" :url="siteLinkIn(dataTable.customer.comment)" size="lg" />
        <dl class="grid grid-cols-1 flex-1 gap-x-4 gap-y-1 text-xs sm:grid-cols-2 lg:grid-cols-3">
          <div v-for="[label, value] in attributionFields(siteAttribution)" :key="label" class="flex gap-1">
            <dt class="text-muted-foreground">{{ label }}:</dt><dd class="break-all">{{ value }}</dd>
          </div>
        </dl>
      </div>
    </section>

    <OrderFormSkeleton v-if="isLoading || isLeadLoading" />

    <div v-else-if="leadError" role="alert" class="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">{{ leadError }}</div>

    <div v-else class="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div class="flex min-w-0 flex-col gap-5">
        <FormSection :icon="Tag" :title="$t('Название продукта')">
          <FormField id="pre-order-name" :label="$t('Название')" :icon="Tag" :error="error('name')">
            <Input
              id="pre-order-name"
              v-model="dataTable.customer.name as string"
              :aria-invalid="!!error('name') || undefined"
              @blur="touch('name')"
            />
          </FormField>
          <div class="mt-4 flex flex-wrap items-center gap-3" role="group" :aria-label="$t('Памятник')">
            <template v-if="product">
              <SiteThumb :image-url="product.imageUrl" :title="product.name" size="md" />
              <div class="min-w-0 flex-1 text-sm">
                <p class="text-muted-foreground text-xs">{{ $t("Памятник") }}</p>
                <p class="font-medium break-words">{{ product.name }}</p>
              </div>
              <Button variant="outline" size="sm" @click="picking = true"><RefreshCw />{{ $t("Заменить") }}</Button>
              <Button variant="ghost" size="sm" @click="setProduct(null)"><X />{{ $t("Убрать") }}</Button>
            </template>
            <Button v-else variant="outline" size="sm" @click="picking = true"><Plus />{{ $t("Выбрать памятник") }}</Button>
          </div>
        </FormSection>

        <FormSection>
          <!-- Варианты: у каждого свои строки, макеты и итог -->
          <div class="mb-4 flex flex-wrap items-center gap-2" role="group" :aria-label="$t('Варианты просчёта')">
            <div
              v-for="v in variantItems"
              :key="v.n"
              class="flex items-center rounded-xl border text-sm transition-colors"
              :class="v.n === activeVariant ? 'bg-primary text-primary-foreground' : 'bg-secondary/50 hover:bg-secondary'"
            >
              <button type="button" class="flex items-baseline gap-2 py-2 pl-3" :class="variantItems.length > 1 ? 'pr-1' : 'pr-3'" :aria-pressed="v.n === activeVariant" @click="variants.open(v.n)">
                <span class="font-medium">{{ v.label }}</span>
                <span class="text-xs tabular-nums opacity-70">{{ formatUAH(v.total) }}</span>
              </button>
              <button v-if="variantItems.length > 1" type="button" class="grid size-8 place-items-center opacity-60 hover:opacity-100" :aria-label="$t('Убрать {0}', [v.label])" @click="removeVariant(v.n, v.label)">
                <X class="size-4" />
              </button>
            </div>
            <div v-if="canAddVariant" class="btn-row flex gap-2 sm:contents">
              <Button variant="ghost" size="sm" @click="variants.add()"><Plus />{{ $t("Вариант") }}</Button>
              <Button variant="ghost" size="sm" @click="variants.duplicate"><Copy />{{ $t("Дублировать вариант") }}</Button>
            </div>
          </div>
          <div v-if="variantItems.length > 1 || variantNames[activeVariant]" class="mb-4 flex flex-col gap-2">
            <Label for="pre-order-variant-name">{{ $t("Название варианта") }}</Label>
            <Input
              id="pre-order-variant-name"
              v-model="variantNames[activeVariant]"
              maxlength="60"
              :placeholder="$t('Например: с установкой')"
            />
          </div>

          <OrderTabs
            :tabs="tabs"
            :model-value="currentTab"
            :class="{ 'mb-4': currentTab }"
            @update:model-value="changeTab"
          />

          <transition name="tab">
            <keep-alive>
              <component
                :is="activeTabComponent"
                :key="`${activeVariant}-${currentTab}`"
                v-bind="activeTabProps"
                @addItem="addItem"
                @selectValue="addSelectedValue"
                @updateInput="updateInput"
                @createCell="createCell"
                @build="onBuildMockup"
                @toggle-remove="toggleMockup"
                @remove="removeItem"
              />
            </keep-alive>
          </transition>
        </FormSection>

        <FormSection :icon="Users" :title="$t('Заказчик')">
          <template #aside><PhoneLinks :phone="dataTable.customer.phone" class="sm:ml-auto" /></template>
          <div class="grid grid-cols-1 gap-x-4 gap-y-[18px] sm:grid-cols-2 lg:grid-cols-3">
            <FormField id="pre-order-first-name" :label="$t('Имя заказчика')" :icon="User" :error="error('first_name')">
              <Input
                id="pre-order-first-name"
                v-model="dataTable.customer.first_name as string"
                :aria-invalid="!!error('first_name') || undefined"
                @blur="touch('first_name')"
              />
            </FormField>
            <FormField id="pre-order-second-name" :label="$t('Фамилия заказчика')" :icon="User" :error="error('second_name')">
              <Input
                id="pre-order-second-name"
                v-model="dataTable.customer.second_name as string"
                :aria-invalid="!!error('second_name') || undefined"
                @blur="touch('second_name')"
              />
            </FormField>
            <FormField id="pre-order-phone" :label="$t('Номер телефона *')" :icon="Phone" :error="error('phone')">
              <!-- Нативное поле (вид как у Input): маска переписывает значение прямо в input -->
              <input
                id="pre-order-phone"
                :value="dataTable.customer.phone ?? ''"
                type="tel"
                class="native-input"
                placeholder="+380(__)-___-__-__"
                :aria-invalid="!!error('phone') || undefined"
                @input="onPhoneInput"
                @blur="touch('phone')"
              />
            </FormField>
            <FormField id="pre-order-source" :label="$t('Источник')" :icon="Store">
              <Select v-model="selectedSource">
                <SelectTrigger id="pre-order-source" class="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="opt in source" :key="opt" :value="opt">{{ $td(opt) }}</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField
              id="pre-order-address"
              :label="$t('Адрес доставки')"
              :icon="MapPoint"
              :error="error('address')"
              class="sm:col-span-2"
            >
              <Input
                id="pre-order-address"
                v-model="dataTable.customer.address as string"
                :aria-invalid="!!error('address') || undefined"
                @blur="touch('address')"
              />
            </FormField>
            <FormField
              id="pre-order-comment"
              :label="$t('Примечание')"
              :icon="Notes"
              :error="error('comment')"
              class="sm:col-span-2 lg:col-span-3"
            >
              <Textarea
                id="pre-order-comment"
                v-model="dataTable.customer.comment as string"
                class="min-h-24"
                :aria-invalid="!!error('comment') || undefined"
                @blur="touch('comment')"
              />
            </FormField>
          </div>
        </FormSection>
      </div>

      <SummaryCard :total="formatFinalPrice">
        <template #actions>
          <Button class="w-full" :disabled="isProcessing || !!siteLeadId && (!dataTable.customer.name?.trim() || !!leadError)" @click="onSave">
            <Loader2 v-if="isProcessing" class="animate-spin" /><Save v-else />{{ $t("Сохранить") }}
          </Button>
          <OfferButton v-if="isOrderCreated && order.id" :pre-order-id="order.id" class="w-full" />
          <Button variant="ghost" class="w-full" as-child>
            <RouterLink to="/calculate"><X class="size-5" />{{ $t("Отменить") }}</RouterLink>
          </Button>
        </template>
      </SummaryCard>
    </div>

    <Dialog v-model:open="picking">
      <DialogContent class="flex h-[85dvh] flex-col sm:max-w-2xl">
        <DialogHead :icon="Tag" :title="$t('Выбрать памятник')" :description="$t('С сайта или загруженный в CRM')" />
        <MonumentPicker class="flex-1" :active-id="product?.id" @pick="onPick" @removed="(id) => product?.id === id && setProduct(null)" />
      </DialogContent>
    </Dialog>
  </div>
</template>

<style lang="scss" scoped>
@import "../TableCreateOrder/editor.scss";
</style>
