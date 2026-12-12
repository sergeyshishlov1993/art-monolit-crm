<script setup lang="ts">
import { Save } from "@/lib/icons";
import IconButton from "@/components/base/IconButton.vue";

// «Сохранить» в строке таблицы: зелёная иконка с подсказкой; без изменений в строке — бледная и неактивная. Клик — на саму кнопку.
defineProps<{ changed?: boolean }>();
</script>

<template>
  <IconButton :icon="Save" label="Сохранить изменения" :disabled="!changed" class="text-success! hover:bg-success/10" />
</template>
