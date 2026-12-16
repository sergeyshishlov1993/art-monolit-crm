<script setup lang="ts">
import { computed, ref } from "vue";
import { FilePen, Loader2, Save, Tag, Trash2 } from "@/lib/icons";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import BulkBar from "@/components/base/BulkBar.vue";
import DialogHead from "@/components/base/DialogHead.vue";
import type { BulkEdit } from "@/composables/useBulkEdit";

// Массовая правка склада, материалов и прихода: общие действия по отмеченным и «сохранить все»
const props = defineProps<{ edit: BulkEdit }>();
// Функции и ref-ы composable: в шаблоне вложенные ref сами не раскрываются
const { selected, selectedRows, busy, fields, dirty, setField, changePrices, saveAll, cancel, removeSelected } = props.edit;

const mode = ref<"field" | "percent" | null>(null);
const field = ref("");
const value = ref<string | number>("");
const open = (next: "field" | "percent") => {
  mode.value = next;
  field.value = "";
  value.value = "";
};
const isText = computed(() => field.value === "name");
const valid = computed(() =>
  mode.value === "percent"
    ? typeof value.value === "number" && value.value > -100 && value.value !== 0
    : !!field.value && String(value.value).trim() !== ""
);
const apply = () => {
  if (!valid.value) return;
  if (mode.value === "percent") changePrices(value.value as number);
  else setField(field.value, value.value);
  mode.value = null;
};
</script>

<template>
  <BulkBar :count="selectedRows.length" :busy="busy" @clear="selected = []">
    <Button variant="outline" size="sm" :disabled="busy" @click="open('field')"><FilePen />{{ $t("Изменить поле") }}</Button>
    <Button variant="outline" size="sm" :disabled="busy" @click="open('percent')"><Tag />{{ $t("Цена на процент") }}</Button>
    <Button variant="ghost" size="sm" class="text-destructive hover:text-destructive" :disabled="busy" @click="removeSelected"><Trash2 />{{ $t("Удалить") }}</Button>
  </BulkBar>

  <div v-if="dirty.length" class="flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2" role="region" :aria-label="$t('Несохранённые правки')">
    <span class="mr-auto text-sm">{{ $t("Правки ещё не сохранены") }}</span>
    <Button variant="ghost" size="sm" :disabled="busy" @click="cancel">{{ $t("Отменить") }}</Button>
    <Button size="sm" :disabled="busy" @click="saveAll">
      <Loader2 v-if="busy" class="animate-spin" /><Save v-else />{{ $t("Сохранить все ({0})", [dirty.length]) }}
    </Button>
  </div>

  <Dialog :open="!!mode" @update:open="(v) => !v && (mode = null)">
    <DialogContent class="sm:max-w-md">
      <DialogHead
        :icon="mode === 'percent' ? Tag : FilePen"
        :title="mode === 'percent' ? $t('Цена на процент') : $t('Изменить поле')"
        :description="$t('Отмечено строк: {0}', [selectedRows.length])"
      />
      <form id="bulk-edit-form" class="grid gap-4" novalidate @submit.prevent="apply">
        <div v-if="mode === 'percent'" class="grid gap-1.5">
          <Label for="bulk-percent">{{ $t("Процент") }}</Label>
          <Input id="bulk-percent" v-model="value" type="number" step="any" autofocus aria-describedby="bulk-percent-hint" />
          <p id="bulk-percent-hint" class="text-muted-foreground text-xs">
            {{ $t("10 — поднять на 10 %, −5 — снизить на 5 %. Меняются «Цена м2» и «Цена детали», до целой гривны.") }}
          </p>
        </div>
        <template v-else>
          <div class="grid gap-1.5">
            <Label for="bulk-field">{{ $t("Поле") }}</Label>
            <Select :model-value="field || undefined" @update:model-value="(v) => ((field = v as string), (value = ''))">
              <SelectTrigger id="bulk-field" class="w-full"><SelectValue :placeholder="$t('Выберите')" /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="f in fields" :key="f.name" :value="f.name">{{ f.label }}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div v-if="field" class="grid gap-1.5">
            <Label for="bulk-value">{{ $t("Новое значение") }}</Label>
            <Input id="bulk-value" :key="field" v-model="value" v-numeric="!isText" :inputmode="isText ? 'text' : 'decimal'" />
          </div>
        </template>
      </form>
      <DialogFooter>
        <Button variant="ghost" @click="mode = null">{{ $t("Отмена") }}</Button>
        <Button type="submit" form="bulk-edit-form" :disabled="!valid">{{ $t("Применить") }}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
