<script setup lang="ts">
import { ref, computed } from "vue";
import { Plus, Trash2 } from "@/lib/icons";
import type { TableColumn } from "@/types/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import IconButton from "@/components/base/IconButton.vue";
import type { RowCard } from "@/components/base/AppTable.vue";
import { confirmDelete } from "@/services/confirm";
import type { OrderFormDead } from "@/stores/Orders";
import type { TabRow } from "./composables/useTableState";
import { tr } from "@/i18n";


const props = defineProps<{
  rows?: OrderFormDead[];
}>();

const data = computed(() => props.rows);
const emit = defineEmits<{
  addItem: [tableName: "rowsDead"];
  updateInput: [tableName: "rowsDead", id: string, row: OrderFormDead, fieldName: string];
  remove: [tableName: "rowsDead", id: string];
  updateRows: [tableName: string, rows: TabRow[]];
}>();
const columns = ref<TableColumn[]>([
  {
    name: "accountNumber",
    required: true,
    label: tr("Номер"),
    align: "left",
    field: "accountNumber",
    sortable: true,
  },

  {
    name: "deadSecondName",
    align: "left",
    label: tr("Фамилия"),
    field: "deadSecondName",
    sortable: true,
  },
  {
    name: "deadName",
    align: "left",
    label: tr("Имя"),
    field: "deadName",
    sortable: true,
  },
  {
    name: "deadSurName",
    align: "left",
    label: tr("Отчество"),
    field: "deadSurName",
    sortable: true,
  },

  {
    name: "deadDateBirth",
    align: "left",
    label: tr("Дата рождения"),
    field: "deadDateBirth",
    sortable: true,
  },

  {
    name: "deadDateDeath",
    align: "left",
    label: tr("Дата смерти"),
    field: "deadDateDeath",
    sortable: true,
  },

  {
    name: "epitaph",
    align: "left",
    label: tr("Эпитафия"),
    field: "epitaph",
  },

  {
    name: "delete",
    label: tr("Удалить"),
    align: "left",
    field: "delete",
  },
]);

const pagination = ref({
  sortBy: "desc",
  descending: false,
  rowsPerPage: 0,
});
function addItem() {
  emit("addItem", "rowsDead");
  opened.value = props.rows?.at(-1)?.id ?? null;
}

function emitValue(row: OrderFormDead, fieldName: string, id: string) {
  emit("updateInput", "rowsDead", id, row, fieldName);
}

function removeItem(id: string) {
  emit("remove", "rowsDead", id);
}

// Маска даты дд.мм.гггг (как mask="##.##.####" у q-input): только цифры, точки ставятся сами
function maskDate(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join(".");
}

function onDateInput(row: OrderFormDead, fieldName: "deadDateBirth" | "deadDateDeath", event: Event) {
  const input = event.target as HTMLInputElement;
  input.value = row[fieldName] = maskDate(input.value);
  emitValue(row, fieldName, row.id!); // у строк формы id есть всегда (uuid), как и раньше
}

// Окно строки на телефоне: id открытой строки
const opened = ref<string | null>(null);
const card = (row: TabRow): RowCard => ({
  title: [row.deadSecondName, row.deadName, row.deadSurName].filter(Boolean).join(" ") || tr("Не заполнено"),
  text: [row.deadDateBirth, row.deadDateDeath].filter(Boolean).join(" – "),
});
const askRemove = (row: TabRow) => confirmDelete(tr("Удалить строку?"), () => removeItem(row.id as string));
</script>

<template>
  <div class="flex flex-col gap-3">
    <app-table
      :rows="data"
      :columns="columns"
      row-key="id"
      hide-bottom
      v-model:pagination="pagination"
      :card="card"
      v-model:opened="opened"
      @open="opened = $event.id"
      @remove="askRemove"
    >
      <template #no-data>
        {{ $t("Нет данных") }}
        <Button variant="outline" @click.stop="addItem"><Plus />{{ $t("Добавить строку") }}</Button>
      </template>

      <template #body-cell-accountNumber="{ rowIndex }">{{ rowIndex + 1 }}</template>

      <template #body-cell="{ row, col }">
        <!-- обычный input: маска сразу переписывает введённое, лишние символы не остаются на экране -->
        <input
          v-if="col.name === 'deadDateBirth' || col.name === 'deadDateDeath'"
          :value="row[col.name]"
          class="cell-input placeholder:text-muted-foreground w-full min-w-28 rounded-lg border text-sm outline-none"
          :placeholder="$t('дд.мм.гггг')"
          inputmode="numeric"
          :aria-label="col.label"
          @input="onDateInput(row, col.name, $event)"
        />
        <Textarea
          v-else-if="col.name === 'epitaph'"
          v-model="row.epitaph"
          class="min-h-9 min-w-56"
          rows="1"
          maxlength="2000"
          :placeholder="$t('Необязательно')"
          :aria-label="col.label"
          @update:model-value="emitValue(row, col.name, row.id)"
        />
        <Input
          v-else
          v-model="row[col.name]"
          class="cell-input min-w-28"
          :placeholder="$t('Внести')"
          :aria-label="col.label"
          @update:model-value="emitValue(row, col.name, row.id)"
        />
      </template>

      <template #body-cell-delete="{ row }">
        <IconButton :icon="Trash2" :label="$t('Удалить')" danger @click="askRemove(row)" />
      </template>
    </app-table>

    <!-- У пустой таблицы кнопка в заглушке -->
    <Button v-if="data?.length" variant="outline" class="self-center" @click="addItem"><Plus />{{ $t("Добавить строку") }}</Button>
  </div>
</template>
