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
import { tr, trData } from "@/i18n";

const { storeArrival, pagination } = useArrivalTable();
const edit = useBulkEdit(storeArrival, "arrival");
const { search, found, selected, dirty } = edit;

const showAdd = ref(false);
const addFields = storeArrival.columns.filter((c) => !["accountNumber", "createdAt", "delete"].includes(c.name));

// Кнопка показывает спиннер, пока идёт запрос
const transferring = ref(false);
// Действие — со всеми строками, даже если поиск показывает не все: поэтому в вопросе полное число
const transfer = () =>
  confirmDelete(tr("Внести на склад все строки прихода: {0}?", [storeArrival.rows.length]), async () => {
    transferring.value = true;
    await storeArrival.transferDataToWarehouse().finally(() => (transferring.value = false));
  }, { title: tr("Внести в склад"), okLabel: tr("Внести") });
const clear = () => confirmDelete(tr("Удалить все строки прихода: {0}?", [storeArrival.rows.length]), storeArrival.clearTableArrival);
// Строка списка на телефоне
const card = (row: Record<string, any>) => { // eslint-disable-line @typescript-eslint/no-explicit-any -- строка таблицы
  const base = edit.card(row);
  return row.note ? { ...base, text: [base.text, trData(row.note)].filter(Boolean).join(" · ") } : base;
};
</script>

<template>
  <div class="page">
    <div class="page-header">
      <SearchInput v-model="search" :placeholder="$t('Поиск по приходу')" />
      <Button @click="showAdd = true"><Plus />{{ $t("Добавить") }}</Button>
    </div>

    <BulkEdit v-slot="{ openRow }" :edit="edit">
      <app-table
        v-model:selected="selected"
        :key="storeArrival.rows.length"
        v-model:pagination="pagination"
        :rows="found"
        :columns="storeArrival.columns"
        row-key="id"
        :card="card"
        @open="openRow"
        :no-data-label="$t('Приход пуст')"
        :filtered="!!search"
        @reset="search = ''"
      >
        <template #body-cell-accountNumber="{ row, rowIndex }">
          <span class="flex items-center gap-2 whitespace-nowrap">
            {{ rowIndex + 1 }}
            <span v-if="row.note" class="bg-secondary text-muted-foreground rounded-full border px-2 py-0.5 text-[11px] pointer-coarse:text-xs font-medium">
              {{ $td(row.note) }}
            </span>
          </span>
        </template>

        <template #body-cell-createdAt="{ row }">{{ storeArrival.formatDate(row.createdAt) }}</template>

        <template #body-cell="{ row, col }">
          <Input
            v-model="row[col.name]"
            v-numeric="col.name !== 'name'"
            class="cell-input"
            :class="col.name === 'name' ? 'min-w-44' : 'min-w-20'"
            :aria-label="col.label"
            :aria-invalid="edit.stateOf(row, col.name)?.ok === false || undefined"
            :title="edit.stateOf(row, col.name)?.text"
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
      <Button variant="ghost" class="text-destructive hover:text-destructive" :disabled="!storeArrival.rows.length" @click="clear"><Eraser />{{ $t("Очистить") }}</Button>
      <Button :disabled="!!dirty.length || !found.length || transferring" @click="transfer">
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
