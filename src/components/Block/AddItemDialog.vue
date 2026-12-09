<script setup lang="ts">
import { ref, watch } from "vue";

// Поле формы. type по умолчанию: name — текст, остальное — число (склад, приход).
export interface FormField {
  name: string;
  label: string;
  type?: "text" | "number" | "password" | "select" | "checkbox";
  options?: { label: string; value: string | null }[];
}
export type FormValue = string | number | boolean | null;

// Окно добавления записи (склад, приход, владелец). save — запрос; окно закрывается только после успеха.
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
const saving = ref(false);

watch(show, (open) => {
  if (open) form.value = {};
});

const typeOf = (field: FormField) => field.type ?? (field.name === "name" ? "text" : "number");
const inputType = (field: FormField) => typeOf(field) as "text" | "number" | "password";
const isRequired = (name: string) => props.required.includes(name);
const rules = (name: string) =>
  isRequired(name) ? [(v: FormValue) => (v !== "" && v != null) || "Обязательное поле"] : [];

async function submit() {
  saving.value = true;
  try {
    // пустые поля не отправляем — иначе в числовую колонку уйдёт ""
    const data = Object.fromEntries(Object.entries(form.value).filter(([, v]) => v !== "" && v != null));
    if (await props.save(data)) show.value = false;
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <q-dialog v-model="show" :maximized="$q.screen.xs">
    <q-card class="add-dialog column no-wrap">
      <q-card-section class="text-subtitle1">{{ title }}</q-card-section>

      <q-form greedy class="col column no-wrap" @submit="submit">
        <q-card-section class="col scroll add-dialog__grid">
          <template v-for="(field, i) in fields" :key="field.name">
            <q-checkbox
              v-if="typeOf(field) === 'checkbox'"
              v-model="form[field.name]"
              :label="field.label"
              dense
              color="primary"
            />
            <q-select
              v-else-if="typeOf(field) === 'select'"
              v-model="form[field.name]"
              :options="field.options"
              :label="field.label + (isRequired(field.name) ? ' *' : '')"
              :rules="rules(field.name)"
              emit-value
              map-options
              outlined
              dense
              hide-bottom-space
              lazy-rules
            />
            <q-input
              v-else
              v-model="form[field.name] as string | number | null | undefined"
              :label="field.label + (isRequired(field.name) ? ' *' : '')"
              :type="inputType(field)"
              :inputmode="typeOf(field) === 'number' ? 'decimal' : 'text'"
              :class="{ 'add-dialog__wide': field.name === 'name' }"
              :rules="rules(field.name)"
              :autofocus="i === 0"
              outlined
              dense
              hide-bottom-space
              lazy-rules
            />
          </template>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat no-caps label="Отмена" v-close-popup />
          <q-btn unelevated no-caps color="primary" label="Сохранить" type="submit" :loading="saving" />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.add-dialog {
  width: 520px;
  max-width: 100%;
}
.add-dialog__grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-content: start;
  gap: 12px;
}
.add-dialog__wide {
  grid-column: 1 / -1;
}
@media (max-width: 599px) {
  .add-dialog__grid {
    grid-template-columns: 1fr;
  }
}
</style>
