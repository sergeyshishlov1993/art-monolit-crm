<script setup lang="ts">
import { ref } from "vue";
import { Eraser, Loader2, PackagePlus, Plus, Trash2 } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import IconButton from "@/components/base/IconButton.vue";
import SaveButton from "@/components/base/SaveButton.vue";
import { confirmDelete } from "@/services/confirm";
import SearchInput from "@/components/base/SearchInput.vue";
import AddItemDialog from "@/components/Block/AddItemDialog.vue";
import { useBulkEdit } from "@/composables/useBulkEdit";
import BulkEdit from "@/components/Block/BulkEdit.vue";
import { useArrivalTable } from "./composables/useArrivalTable";
import { useArrivalActions } from "./composables/useArrivalActions";
import { useArrivalFilters } from "./composables/useArrivalFilters";

const { storeArrival, pagination } = useArrivalTable();
const { allowOnlyNumbers, clearTableArrival } = useArrivalActions();
const { searchQuery } = useArrivalFilters();
const edit = useBulkEdit(storeArrival);
const { selected, dirty } = edit;

const showAdd = ref(false);
const addFields = storeArrival.columns.filter((c) => !["accountNumber", "createdAt", "delete"].includes(c.name));

// Кнопка показывает спиннер, пока идёт запрос
const transferring = ref(false);
const transfer = async () => {
  transferring.value = true;
  await storeArrival.transferDataToWarehouse().finally(() => (transferring.value = false));
};
</script>

<template>
  <div class="page">
    <div class="page-header">
      <SearchInput v-model="searchQuery" :placeholder="$t('Поиск по приходу')" />
      <Button @click="showAdd = true"><Plus />{{ $t("Добавить") }}</Button>
    </div>

    <BulkEdit :edit="edit">
      <app-table
        v-model:selected="selected"
        :key="storeArrival.rows.length"
        v-model:pagination="pagination"
        :rows="storeArrival.rows"
        :columns="storeArrival.columns"
        row-key="id"
        :no-data-label="$t('Приход пуст')"
      >
        <template #body-cell-accountNumber="{ pageIndex }">{{ pageIndex + 1 }}</template>

        <template #body-cell-createdAt="{ row }">{{ storeArrival.formatDate(row.createdAt) }}</template>

        <template #body-cell="{ row, col }">
          <Input
            v-model="row[col.name]"
            v-numeric="col.name !== 'name'"
            class="cell-input min-w-20"
            :aria-label="col.label"
            :aria-invalid="edit.stateOf(row, col.name)?.ok === false || undefined"
            :title="edit.stateOf(row, col.name)?.text"
            @keypress="allowOnlyNumbers($event, col.name)"
            @focus="edit.track(row)"
          />
        </template>

        <template #body-cell-delete="{ row }">
          <div class="flex items-center gap-1">
            <SaveButton :changed="edit.isDirty(row) && !edit.hasErrors(row) && !edit.busy.value" @click="edit.save([row])" />
            <IconButton :icon="Trash2" :label="$t('Удалить')" danger @click="confirmDelete($t('Удалить «{0}»?', [row.name || $t('строку')]), () => storeArrival.handleDelete(row))" />
          </div>
        </template>
      </app-table>
    </BulkEdit>

    <div class="flex flex-wrap justify-end gap-2 border-t pt-4">
      <Button variant="ghost" class="text-destructive hover:text-destructive" @click="clearTableArrival()"><Eraser />{{ $t("Очистить") }}</Button>
      <Button :disabled="!!dirty.length || !storeArrival.rows.length || transferring" @click="transfer">
        <Loader2 v-if="transferring" class="animate-spin" /><PackagePlus v-else />{{ $t("Внести в склад") }}
      </Button>
    </div>

    <AddItemDialog
      v-model="showAdd"
      :title="$t('Новый приход')"
      :fields="addFields"
      :required="['name', 'length', 'width', 'thickness', 'quantity']"
      :save="storeArrival.createItem"
    />
  </div>
</template>
