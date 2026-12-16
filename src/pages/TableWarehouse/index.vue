<script setup lang="ts">
import { ref } from "vue";
import { Plus, Trash2 } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import IconButton from "@/components/base/IconButton.vue";
import SaveButton from "@/components/base/SaveButton.vue";
import { confirmDelete } from "@/services/confirm";
import SearchInput from "@/components/base/SearchInput.vue";
import AddItemDialog from "@/components/Block/AddItemDialog.vue";
import { useBulkEdit } from "@/composables/useBulkEdit";
import BulkEdit from "@/components/Block/BulkEdit.vue";
import { useWarehouseLogic } from "./composables/useWarehouseLogic";
import { useWarehouseSearch } from "./composables/useWarehouseSearch";
import { allowOnlyNumbers } from "./composables/useWarehouseInputs";

const { storeWarehouse } = useWarehouseLogic();
const { searchQuery, pagination } = useWarehouseSearch();
const edit = useBulkEdit(storeWarehouse);
const { selected } = edit;

const showAdd = ref(false);
const addFields = storeWarehouse.columns.filter((c) => !["accountNumber", "createdAt", "delete", "defective"].includes(c.name));
</script>

<template>
  <div class="page">
    <div class="page-header">
      <SearchInput v-model="searchQuery" :placeholder="$t('Поиск по складу')" />
      <Button @click="showAdd = true"><Plus />{{ $t("Добавить") }}</Button>
    </div>

    <BulkEdit :edit="edit">
      <app-table
        v-model:selected="selected"
        v-model:pagination="pagination"
        :rows="storeWarehouse.rows"
        :columns="storeWarehouse.columns"
        row-key="id"
        :no-data-label="$t('На складе пока пусто')"
      >
        <template #body-cell-accountNumber="{ pageIndex }">{{ pageIndex + 1 }}</template>

        <template #body-cell-createdAt="{ row }">{{ storeWarehouse.formatDate(row.createdAt) }}</template>

        <template #body-cell="{ row, col }">
          <Input
            v-model="row[col.name]"
            v-numeric="col.name !== 'name'"
            class="cell-input min-w-20"
            :aria-label="col.label"
            :aria-invalid="edit.stateOf(row, col.name)?.ok === false || undefined"
            :title="edit.stateOf(row, col.name)?.text"
            @focus="edit.track(row)"
            @keypress="allowOnlyNumbers($event, col.name)"
          />
        </template>

        <template #body-cell-delete="{ row }">
          <div class="flex items-center gap-1">
            <SaveButton :changed="edit.isDirty(row) && !edit.hasErrors(row) && !edit.busy.value" @click="edit.save([row])" />
            <IconButton :icon="Trash2" :label="$t('Удалить')" danger @click="confirmDelete($t('Удалить «{0}»?', [row.name || $t('строку')]), () => storeWarehouse.handleDelete(row))" />
          </div>
        </template>
      </app-table>
    </BulkEdit>

    <AddItemDialog
      v-model="showAdd"
      :title="$t('Новая позиция на складе')"
      :fields="addFields"
      :required="['name', 'length', 'width', 'thickness', 'quantity']"
      :save="storeWarehouse.createItem"
    />
  </div>
</template>
