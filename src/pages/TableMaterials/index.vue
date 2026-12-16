<script setup lang="ts">
import { ref } from "vue";
import { Eraser, FileDown, Loader2, Plus, Trash2, Truck } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import IconButton from "@/components/base/IconButton.vue";
import SaveButton from "@/components/base/SaveButton.vue";
import { confirmDelete } from "@/services/confirm";
import SearchInput from "@/components/base/SearchInput.vue";
import AddItemDialog from "@/components/Block/AddItemDialog.vue";
import { useBulkEdit } from "@/composables/useBulkEdit";
import BulkEdit from "@/components/Block/BulkEdit.vue";
import { useMaterialsFilters } from "./composables/useMaterialsFilters";
import { useMaterialsActions } from "./composables/useMaterialsActions";
import { useMaterialsPDF } from "./composables/useMaterialsPDF";
import { useMaterialsTable } from "./composables/useMaterialsTable";
import { useMaterialsStoreInit } from "./composables/useMaterialsStoreInit";
import type { MaterialTableRow } from "@/stores/Materials";
import { dateLocale } from "@/i18n";

const { searchQuery } = useMaterialsFilters();
const { allowOnlyNumbers, clearTableMaterials } = useMaterialsActions();
const { generatePDF } = useMaterialsPDF();
const { storeMaterials, pagination } = useMaterialsTable();
const edit = useBulkEdit(storeMaterials);
const { selected, dirty } = edit;

useMaterialsStoreInit();

const showAdd = ref(false);
const addFields = storeMaterials.columns.filter((c) => !["accountNumber", "createdAt", "delete"].includes(c.name));

// Кнопка показывает спиннер, пока идёт запрос
const transferring = ref(false);
const transfer = async () => {
  transferring.value = true;
  await storeMaterials.transferDataToArrival().finally(() => (transferring.value = false));
};
</script>

<template>
  <div class="page">
    <div class="page-header">
      <SearchInput v-model="searchQuery" :placeholder="$t('Поиск по материалам')" />
      <div class="flex flex-wrap gap-2">
        <Button variant="outline" @click="generatePDF"><FileDown />{{ $t("Сгенерировать PDF") }}</Button>
        <Button @click="showAdd = true"><Plus />{{ $t("Добавить") }}</Button>
      </div>
    </div>

    <BulkEdit :edit="edit">
      <app-table
        v-model:selected="selected"
        v-model:pagination="pagination"
        :rows="storeMaterials.rows"
        :columns="storeMaterials.columns"
        row-key="id"
        :row-class="(row: MaterialTableRow) => row.isCreateMenedger && 'highlight-row'"
        :no-data-label="$t('Материалов пока нет')"
      >
        <template #body-cell-accountNumber="{ row, pageIndex }">
          <span class="flex items-center gap-2 whitespace-nowrap">
            {{ pageIndex + 1 }}
            <span v-if="row.isCreateMenedger" class="bg-secondary text-muted-foreground rounded-full border px-2 py-0.5 text-[11px] font-medium">
              {{ $t("Менеджер") }}
            </span>
          </span>
        </template>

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

        <template #body-cell-createdAt="{ row }">{{ storeMaterials.formatDate(row.createdAt) }}</template>

        <template #body-cell-delete="{ row }">
          <div class="flex items-center gap-1">
            <SaveButton :changed="edit.isDirty(row) && !edit.hasErrors(row) && !edit.busy.value" @click="edit.save([row])" />
            <IconButton :icon="Trash2" :label="$t('Удалить')" danger @click="confirmDelete($t('Удалить материал «{0}»?', [row.name || $t('без названия')]), () => storeMaterials.handleDelete(row))" />
          </div>
        </template>
      </app-table>
    </BulkEdit>

    <div class="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
      <div class="flex items-baseline gap-2">
        <span class="text-muted-foreground">{{ $t("Общий вес") }}</span>
        <span class="text-success text-xl font-semibold tabular-nums">
          {{ storeMaterials.calculateTotalWeight().toLocaleString(dateLocale) }} {{ $t("кг") }}
        </span>
      </div>
      <div class="flex flex-wrap gap-2">
        <Button variant="ghost" class="text-destructive hover:text-destructive" @click="clearTableMaterials()">
          <Eraser />{{ $t("Очистить") }}
        </Button>
        <Button :disabled="!!dirty.length || !storeMaterials.rows.length || transferring" @click="transfer">
          <Loader2 v-if="transferring" class="animate-spin" /><Truck v-else />{{ $t("Внести в приход") }}
        </Button>
      </div>
    </div>

    <AddItemDialog
      v-model="showAdd"
      :title="$t('Новый материал')"
      :fields="addFields"
      :required="['name', 'length', 'width', 'thickness', 'quantity']"
      :save="storeMaterials.createItem"
    />
  </div>
</template>

<style scoped>
/* Строки, созданные менеджером: нейтральный фон и полоса слева */
:deep(.highlight-row) {
  background: var(--secondary);
}
:deep(.highlight-row td:first-child) {
  box-shadow: inset 3px 0 0 var(--success);
}
</style>
