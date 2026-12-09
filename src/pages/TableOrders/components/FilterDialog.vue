<template>
  <q-dialog
    :model-value="props.showFilters"
    position="right"
    full-height
    @update:model-value="closeDialog"
  >
    <q-card class="filter-modal column no-wrap">
      <q-card-section class="row justify-between items-center">
        <div class="text-h6">Фильтры</div>
        <q-btn
          icon="close"
          flat
          round
          dense
          @click="emit('update:showFilters', false)"
        />
      </q-card-section>

      <q-separator />

      <q-card-section class="col scroll filters">
        <div>
          <q-input
            v-model="formattedDateRange"
            outlined
            dense
            label="Выберите период"
            readonly
            @click="toggleCalendar"
          >
            <template v-slot:prepend>
              <q-icon
                name="event"
                class="cursor-pointer"
                @click="toggleCalendar"
              />
            </template>
          </q-input>

          <q-popup-proxy
            v-model="showCalendar"
            transition-show="scale"
            transition-hide="scale"
          >
            <q-date
              v-model="selectedDateRange"
              range
              mask="YYYY-MM-DD"
              default-year-month="2025/01"
              @update:model-value="updateAndCloseCalendar"
            />
          </q-popup-proxy>
        </div>

        <q-select
          v-model="selectedStatus"
          :options="statusOptions"
          outlined
          dense
          label="Статус"
          @update:model-value="filterStatus"
          @popup-show="closeCalendar"
        />

        <q-select
          v-if="props.isAllStores"
          v-model="selectedStores"
          :options="storeOptions"
          emit-value
          map-options
          option-value="id"
          option-label="name"
          outlined
          dense
          label="Магазины"
          @update:model-value="handleStoreChange"
          @popup-show="closeCalendar"
        />

        <q-select
          v-model="selectedSource"
          :options="sourceOptions"
          outlined
          dense
          label="Источник"
          @update:model-value="selectSource"
          @popup-show="closeCalendar"
        />

        <q-card flat class="q-pa-md totals">
          <div class="row justify-between">
            <span class="text-muted">Количество заказов</span>
            <span class="total">{{ props.totalOrders }} шт</span>
          </div>
          <div class="row justify-between">
            <span class="text-muted">Общая сумма заказов</span>
            <span class="total">{{ props.formattedTotalSum }}</span>
          </div>
        </q-card>
      </q-card-section>

      <q-separator />

      <q-card-actions align="right" class="q-pa-md">
        <q-btn
          flat
          color="negative"
          icon="clear"
          label="Сбросить"
          no-caps
          @click="resetFilters"
        />
        <q-btn
          unelevated
          color="primary"
         
          icon="calculate"
          label="Пересчитать"
          no-caps
          @click="handlerCalculationOrder"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useOrdersFilters } from "../composables/useOrdersFilters";
import type { OrderStatusOption } from "../composables/useOrdersFilters";
import type { StoreOption } from "@/stores/Owner";

const props = defineProps<{
  showFilters?: boolean;
  totalOrders?: number;
  formattedTotalSum?: string;
  storeOptions?: StoreOption[];
  sourceOptions?: string[];
  statusOptions?: OrderStatusOption[];
  isAllStores?: boolean;
}>();

const emit = defineEmits<{ "update:showFilters": [value: boolean] }>();

const {
  formattedDateRange,
  selectedDateRange,
  selectedStores,
  selectedStatus,
  updateFormattedDateRange,
  handleStoreChange,
  filterStatus,
  resetFilters,
  selectedSource,
  selectSource,
  handlerCalculationOrder,
} = useOrdersFilters();

const showCalendar = ref(false);
const toggleCalendar = (event: Event) => {
  event.stopPropagation();
  showCalendar.value = !showCalendar.value;
};
const closeCalendar = () => {
  showCalendar.value = false;
};
const updateAndCloseCalendar = (value: Parameters<typeof updateFormattedDateRange>[0]) => {
  updateFormattedDateRange(value);
  closeCalendar();
};
const closeDialog = (value: boolean) => {
  if (!value) {
    emit("update:showFilters", false);
  }
};
</script>

<style lang="scss" scoped>
.filter-modal {
  width: 420px;
  max-width: 100vw;
}

.filters {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.totals {
  display: grid;
  gap: 8px;
}

.total {
  font-weight: 600;
}
</style>
