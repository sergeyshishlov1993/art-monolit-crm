<template>
  <div class="page">
    <div class="page-header">
      <h1 class="page-title">Просчёты</h1>
      <div class="row items-center q-gutter-sm">
        <q-input
          class="search"
          v-model="searchQuery"
          @update:model-value="handlerSearch()"
          outlined
          dense
          placeholder="Поиск по просчетам"
          clearable
        >
          <template #prepend><q-icon name="search" /></template>
        </q-input>
        <q-btn unelevated color="primary" icon="add" label="Новый просчет" no-caps @click="addItem" />
      </div>
    </div>

    <div class="filters">
      <div>
        <q-input
          class="filter"
          v-model="formattedDateRange"
          outlined
          dense
          label="Период"
          readonly
          @focus="showCalendar = true"
        >
          <template v-slot:prepend>
            <q-icon
              name="event"
              class="cursor-pointer"
              @click="showCalendar = true"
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
            @update:model-value="updateFormattedDateRange"
          />
        </q-popup-proxy>
      </div>

      <q-select
        v-model="selectedStatus"
        :options="statusOptions"
        outlined
        dense
        class="filter"
        @update:model-value="filterStatus(selectedStatus as PreOrderStatusOption)"
      ></q-select>

      <q-select
        v-if="storeUser.user && storeUser.user.address === 'Все магазины'"
        v-model="selectedStores"
        :options="storeOwner.storeOptions"
        outlined
        dense
        emit-value
        map-options
        option-value="id"
        option-label="name"
        label="Магазин"
        class="filter"
        @update:model-value="handleStoreChange"
      />

      <q-btn flat color="primary" icon="clear" label="Сбросить" no-caps @click="resetFilters" />
    </div>

    <div>
      <app-table
        class="my-sticky-header-table"
        :rows="store.rows"
        :columns="store.columns"
        row-key="accountNumber"
        v-model:pagination="store.pagination"
        @request="onRequest"
      >
        <template v-slot:header="props">
          <q-tr :props="props">
            <q-th auto-width></q-th>
            <q-th v-for="col in props.cols" :key="col.name" :props="props">
              {{ col.label }}
            </q-th>
          </q-tr>
        </template>

        <template v-slot:body="props">
          <q-tr :props="props">
            <q-td>
              <q-btn
                flat
                round
                dense
                @click.stop="props.expand = !props.expand"
                :icon="props.expand ? 'expand_less' : 'expand_more'"
              ></q-btn>
            </q-td>

            <q-td
              v-for="col in props.cols"
              :key="col.name"
              :props="props"
              @click="openOrder(props.row)"
            >
              <template v-if="col.name === 'accountNumber'">
                <q-td>{{ props.pageIndex + 1 }}</q-td>
              </template>

              <template v-if="col.name === 'isDraft'">
                <q-icon
                  name="edit_document"
                  size="20px"
                  :color="!props.row.isDraft ? 'positive' : 'warning'"
                >
                  <q-tooltip>
                    {{ !props.row.isDraft ? "Заказан" : "На этапе просчета" }}
                  </q-tooltip>
                </q-icon>
              </template>

              <template v-else-if="col.name === 'move'">
                <div @click.stop>
                  <q-btn
                    flat
                    round
                    dense
                    color="primary"
                    icon="swap_horiz"
                    :disable="!props.row.isDraft"
                    @click="moveItem(props.row)"
                  >
                    <q-tooltip>
                      {{ !props.row.isDraft ? "В заказах" : "Внести в заказы" }}
                    </q-tooltip>
                  </q-btn>
                </div>
              </template>

              <template v-else-if="col.name === 'action'">
                <div @click.stop>
                  <q-btn
                    flat
                    round
                    dense
                    color="negative"
                    icon="delete"
                    @click="removeItem(props.row.id)"
                  >
                    <q-tooltip>Удалить</q-tooltip>
                  </q-btn>
                </div>
              </template>

              <template v-else>
                {{ col.value }}
              </template>
            </q-td>
          </q-tr>

          <q-tr v-show="props.expand" :props="props">
            <q-td :colspan="store.columns.length">
              <div class="details">
                <p><strong>Детали просчета</strong></p>
                <p>
                  Имя: {{ props.row.first_name }} {{ props.row.second_name }}
                </p>
                <p>Телефон: {{ props.row.phone }}</p>
                <p>Название: {{ props.row.name }}</p>
                <p>
                  Дата:
                  {{
                    new Date(props.row.createdAt).toLocaleString("ru-RU", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })
                  }}
                </p>
                <p>Цена: {{ props.row.totalPrice }} грн</p>
              </div>
            </q-td>
          </q-tr>
        </template>
      </app-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { usePreOrders } from "@/stores/PreOrders";
import { useUserStore } from "@/stores/User";
import { useOwner } from "@/stores/Owner";

import { usePreOrderFilters } from "./composables/usePreOrderFilters";
import type { PreOrderStatusOption } from "./composables/usePreOrderFilters";
import { usePreOrderActions } from "./composables/usePreOrderActions";
import { usePreOrderPagination } from "./composables/usePreOrderPagination";
import { usePreOrderStoreInit } from "./composables/usePreOrderStoreInit";

const {
  formattedDateRange,
  selectedDateRange,
  selectedStores,
  statusOptions,
  selectedStatus,
  searchQuery,
  showCalendar,
  updateFormattedDateRange,
  handleStoreChange,
  filterStatus,
  handlerSearch,
  resetFilters,
} = usePreOrderFilters();
// в шаблоне selectedStatus приводится к PreOrderStatusOption: к @update:model-value q-select (без emit-value) уже положил объект опции

const { addItem, openOrder, moveItem, removeItem } =
  usePreOrderActions();

const { onRequest } = usePreOrderPagination();

usePreOrderStoreInit();

const store = usePreOrders();
const storeOwner = useOwner();
const storeUser = useUserStore();
</script>

<style lang="scss" scoped>
.search {
  width: 320px;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;

  .filter {
    width: 240px;
  }

  @media (max-width: 600px) {
    > *,
    .filter {
      width: 100%;
    }
  }
}

.details {
  display: grid;
  gap: 4px;
  padding: 8px 12px;
  color: var(--muted);
  white-space: normal;

  strong {
    color: var(--text);
  }
}
</style>
