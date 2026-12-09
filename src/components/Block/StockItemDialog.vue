<script setup>
import { ref, watch } from "vue";

// Окно добавления позиции (склад, приход). fields — колонки таблицы, save — запрос; окно закрывается только после успеха.
const props = defineProps({
  title: { type: String, required: true },
  fields: { type: Array, required: true },
  required: { type: Array, default: () => [] },
  save: { type: Function, required: true },
});
const show = defineModel({ type: Boolean });

const form = ref({});
const saving = ref(false);

watch(show, (open) => {
  if (open) form.value = {};
});

const isRequired = (name) => props.required.includes(name);
const rules = (name) => (isRequired(name) ? [(v) => (v !== "" && v != null) || "Обязательное поле"] : []);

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
    <q-card class="stock-dialog column no-wrap">
      <q-card-section class="text-subtitle1">{{ title }}</q-card-section>

      <q-form greedy class="col column no-wrap" @submit="submit">
        <q-card-section class="col scroll stock-dialog__grid">
          <q-input
            v-for="field in fields"
            :key="field.name"
            v-model="form[field.name]"
            :label="field.label + (isRequired(field.name) ? ' *' : '')"
            :type="field.name === 'name' ? 'text' : 'number'"
            :inputmode="field.name === 'name' ? 'text' : 'decimal'"
            :class="{ 'stock-dialog__wide': field.name === 'name' }"
            :rules="rules(field.name)"
            :autofocus="field.name === 'name'"
            outlined
            dense
            hide-bottom-space
            lazy-rules
          />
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
.stock-dialog {
  width: 520px;
  max-width: 100%;
}
.stock-dialog__grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.stock-dialog__wide {
  grid-column: 1 / -1;
}
@media (max-width: 599px) {
  .stock-dialog__grid {
    grid-template-columns: 1fr;
  }
}
</style>
