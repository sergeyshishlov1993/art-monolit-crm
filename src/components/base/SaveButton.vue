<script setup lang="ts">
import { Save } from "@/lib/icons";
import IconButton from "@/components/base/IconButton.vue";

// «Сохранить» в строке таблицы: иконка с подсказкой; зелёная, пока в строке есть несохранённые изменения. Клик — на саму кнопку.
defineProps<{ changed?: boolean }>();
</script>

<template>
  <IconButton :icon="Save" label="Сохранить изменения" :disabled="!changed" :class="changed && 'text-success! hover:bg-success/10'" />
</template>
