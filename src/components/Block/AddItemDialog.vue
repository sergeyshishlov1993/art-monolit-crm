<script setup lang="ts">
import { ref, watch } from "vue";
import { AddSquare, Loader2 } from "@/lib/icons";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import DialogHead from "@/components/base/DialogHead.vue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Поле формы. type по умолчанию: name — текст, остальное — число (склад, приход, материалы).
export interface FormField {
  name: string;
  label: string;
  type?: "text" | "number" | "password" | "select" | "checkbox";
  options?: { label: string; value: string | null }[];
}
export type FormValue = string | number | boolean | null;

// Окно добавления записи (склад, приход, материалы, владелец). save — запрос; окно закрывается только после успеха.
const props = withDefaults(
  defineProps<{
    title: string;
    fields: FormField[];
    required?: string[];
    save: (data: Record<string, FormValue>) => Promise<boolean>;
  }>(),
  { required: () => [] }
);
const show = defineModel<boolean>();

const form = ref<Record<string, FormValue>>({});
const errors = ref<Record<string, boolean>>({});
const saving = ref(false);

watch(show, (open) => {
  if (!open) return;
  form.value = {};
  errors.value = {};
});

const typeOf = (field: FormField) => field.type ?? (field.name === "name" ? "text" : "number");
const isRequired = (name: string) => props.required.includes(name);
const isEmpty = (v: FormValue | undefined) => v === "" || v == null;

// Select reka-ui не принимает null как значение пункта — «пусто» передаём строкой
const NONE = "__none__";

async function submit() {
  errors.value = Object.fromEntries(props.required.filter((name) => isEmpty(form.value[name])).map((name) => [name, true]));
  if (Object.keys(errors.value).length) return;
  saving.value = true;
  try {
    // пустые поля не отправляем — иначе в числовую колонку уйдёт ""
    const data = Object.fromEntries(Object.entries(form.value).filter(([, v]) => !isEmpty(v)));
    if (await props.save(data)) show.value = false;
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Dialog v-model:open="show">
    <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-[560px]">
      <DialogHead :icon="AddSquare" :title="title" :description="$t('Поля со звёздочкой обязательны')" />

      <form id="add-item-form" class="grid grid-cols-1 gap-4 sm:grid-cols-2" novalidate @submit.prevent="submit">
        <template v-for="(field, i) in fields" :key="field.name">
          <label v-if="typeOf(field) === 'checkbox'" class="flex items-center gap-2.5 text-sm sm:col-span-2">
            <Checkbox
              :model-value="!!form[field.name]"
              @update:model-value="(v) => (form[field.name] = !!v)"
            />
            {{ field.label }}
          </label>

          <div v-else class="flex flex-col gap-1.5" :class="field.name === 'name' && 'sm:col-span-2'">
            <Label :for="`f-${field.name}`">
              {{ field.label }}<span v-if="isRequired(field.name)" class="text-destructive">*</span>
            </Label>
            <Select
              v-if="typeOf(field) === 'select'"
              :model-value="form[field.name] == null ? undefined : String(form[field.name])"
              @update:model-value="(v) => (form[field.name] = v === NONE ? null : (v as string))"
            >
              <SelectTrigger :id="`f-${field.name}`" class="w-full" :aria-invalid="errors[field.name] || undefined">
                <SelectValue :placeholder="$t('Выберите')" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="opt in field.options" :key="opt.value ?? NONE" :value="opt.value ?? NONE">
                  {{ opt.label }}
                </SelectItem>
              </SelectContent>
            </Select>
            <Input
              v-else
              :id="`f-${field.name}`"
              v-model="form[field.name] as string | number | undefined"
              :type="typeOf(field)"
              :inputmode="typeOf(field) === 'number' ? 'decimal' : 'text'"
              v-numeric="typeOf(field) === 'number'"
              :autofocus="i === 0"
              :aria-invalid="errors[field.name] || undefined"
            />
            <p v-if="errors[field.name]" class="text-destructive text-xs">{{ $t("Обязательное поле") }}</p>
          </div>
        </template>
      </form>

      <DialogFooter>
        <Button variant="ghost" @click="show = false">{{ $t("Отмена") }}</Button>
        <Button type="submit" form="add-item-form" :disabled="saving">
          <Loader2 v-if="saving" class="size-4" />{{ $t("Сохранить") }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
