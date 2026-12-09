<template>
  <div class="page">
    <div class="page-header">
      <h1 class="page-title">Заказы <span class="text-muted">· {{ store.pagination.rowsNumber }}</span></h1>
      <div class="row items-center q-gutter-sm">
        <q-input
          class="search"
          v-model="searchQuery"
          @update:model-value="handlerSearch()"
          outlined
          dense
          placeholder="Поиск по заказам"
          clearable
        >
          <template #prepend><q-icon name="search" /></template>
        </q-input>
        <q-btn outline color="primary" icon="tune" label="Фильтры" no-caps @click="showFilters = true" />
        <q-btn v-if="canWrite" unelevated color="primary" text-color="black" icon="add" label="Новый заказ" no-caps @click="addItem" />
      </div>
    </div>

    <FilterDialog
      v-model:showFilters="showFilters"
      :totalOrders="store.totalOrders"
      :formattedTotalSum="formattedTotalSum"
      :storeOptions="storeOwner.storeOptions"
      :sourceOptions="source"
      :statusOptions="statusOptions"
      :isAllStores="storeUser.user?.address === 'Все магазины'"
    />

    <div>
      <app-table
        class="my-sticky-header-table"
        flat
        bordered
        dense
        :rows="store.rows"
        :columns="filteredColumns"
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
              @click="openOrder(props.row.id, props.row.isDraft)"
            >
              <template v-if="col.name === 'accountNumber'">
                <q-td>
                  <div class="account-number">
                    <q-icon v-if="props.row.isDraft" name="edit_note" size="20px" color="warning">
                      <q-tooltip>Черновик</q-tooltip>
                    </q-icon>
                    {{ props.pageIndex + 1 }}
                  </div>
                </q-td>
              </template>

              <template v-if="col.name === 'status'">
                <div @click.stop>
                  <div style="max-width: 220px">
                    <q-select
                      dense
                      borderless
                      options-dense
                      v-model="props.row.activeStatuses"
                      :options="statusOptions"
                      multiple
                      emit-value
                      map-options
                      :display-value="
                        lastActiveStatus(props.row.activeStatuses)
                      "
                      @update:model-value="updateStatuses(props.row)"
                      :class="getStatusClass(props.row.activeStatuses)"
                    >
                      <template
                        v-slot:option="{
                          itemProps,
                          opt,
                          selected,
                          toggleOption,
                        }"
                      >
                        <q-item v-bind="itemProps">
                          <q-item-section>
                            <q-item-label>{{ opt.label }}</q-item-label>
                          </q-item-section>
                          <q-item-section side>
                            <q-toggle
                              :model-value="selected"
                              @update:model-value="toggleOption(opt)"
                            ></q-toggle>
                          </q-item-section>
                        </q-item>
                      </template>
                    </q-select>
                  </div>
                </div>
              </template>

              <template v-else-if="col.name === 'action'">
                <div @click.stop>
                  <q-btn
                    v-if="permissionStore.isOwner || props.row.isDraft"
                    flat
                    color="negative"
                    icon="delete"
                    round
                    dense
                    @click="
                      removeOrder(
                        props.row.id,
                        props.row.name,
                        props.row.isDraft,
                        props.row.isPublic
                      )
                    "
                  ></q-btn>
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
                <p><strong>Детали заказа</strong></p>
                <p>Название: {{ props.row.name }}</p>
                <p>
                  Имя: {{ props.row.first_name }} {{ props.row.second_name }}
                </p>
                <p>Телефон: {{ props.row.phone }}</p>
                <p>Адрес: {{ props.row.address }}</p>
                <p class="comment">Комментарий: {{ props.row.comment }}</p>
                <p>
                  Цена:
                  {{ parseFloat(props.row.totalPrice).toLocaleString("ru-RU") }}
                  грн
                </p>
                <p>
                  Дата создания:
                  {{
                    new Date(props.row.createdAt).toLocaleString("ru-RU", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })
                  }}
                </p>
              </div>
            </q-td>
          </q-tr>
        </template>
      </app-table>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useUserStore } from "@/stores/User";
import { usePermissionStore } from "@/stores/PermissionStore";
import { useOrders } from "@/stores/Orders";
import { useOrdersFilters } from "./composables/useOrdersFilters";
import { useOrdersActions } from "./composables/useOrdersActions";
import { useOrdersPagination } from "./composables/useOrdersPagination";
import { useOrdersStoreInit } from "./composables/useOrdersStoreInit";
import { useOrdersStatus } from "./composables/useOrdersStatus";
import { useOwner } from "@/stores/Owner";

import FilterDialog from "./components/FilterDialog.vue";

const source = ["Google", "Facebook", "Instagram", "Рекомендация", "Магазин"];
const store = useOrders();
const storeOwner = useOwner();
const storeUser = useUserStore();
const showFilters = ref(false);
const permissionStore = usePermissionStore();
const canWrite = permissionStore.hasPermission("can_write_orders");

const {
  selectedStores,
  statusOptions,
  searchQuery,
  handlerSearch,
} = useOrdersFilters();

const { addItem, openOrder, removeOrder } = useOrdersActions(canWrite);
const { onRequest } = useOrdersPagination(storeUser, selectedStores);
const { getStatusClass, lastActiveStatus, updateStatuses } = useOrdersStatus(
  statusOptions,
  store
);

useOrdersStoreInit();

const filteredColumns = computed(() => {
  if (canWrite) {
    return store.columns;
  }
  return store.columns.filter((col) => col.name !== "action");
});
const formattedTotalSum = computed(() => {
  return new Intl.NumberFormat("ru-RU").format(store.totalSum) + " грн";
});

</script>

<style lang="scss" scoped>
.search {
  width: 320px;
}

.account-number {
  display: flex;
  align-items: center;
  gap: 6px;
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

// Статусы: цветная точка + цвет текста, без заливки
@mixin status($color) {
  :deep(.q-field__native),
  :deep(.q-field__append) {
    color: $color !important;
    font-weight: 500;
  }
  :deep(.q-field__native) {
    flex-wrap: nowrap;
    align-items: center;
  }
  :deep(.q-field__native)::before {
    content: "";
    display: inline-block;
    width: 7px;
    height: 7px;
    margin-right: 8px;
    border-radius: 50%;
    background: $color;
    flex-shrink: 0;
  }
}
.status-new { @include status(#e3a008); }
.status-layout { @include status(#3e8ef7); }
.status-layout_accepted { @include status(#3fb97f); }
.status-engraving_front { @include status(#e8853d); }
.status-engraving_reverse { @include status(#e0702a); }
.status-engraving_plate { @include status(#e5603f); }
.status-engraving_stand { @include status(#8b6fe0); }
.status-milling { @include status(#a084f0); }
.status-concreting { @include status(#3bb7e0); }
.status-laying_tiles { @include status(#e0609a); }
.status-installation { @include status(#7cbf3f); }
.status-completed { @include status(#c9a24d); }
.status-default { @include status(#8a8a93); }
</style>
