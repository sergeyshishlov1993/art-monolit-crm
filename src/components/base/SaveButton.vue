<script setup lang="ts">
import { Save } from "@/lib/icons";
import IconButton from "@/components/base/IconButton.vue";

// «Сохранить» в строке таблицы: зелёная дискета 24px (цвет success — ярче в тёмной теме), крупнее корзины рядом, с подсказкой.
// Без изменений в строке — неактивна, но выглядит так же (не бледнеет). Клик — на саму кнопку.
defineProps<{ changed?: boolean }>();
</script>

<template>
  <IconButton
    :icon="Save"
    :label="$t('Сохранить изменения')"
    :disabled="!changed"
    class="text-success! disabled:opacity-100 [&_svg]:size-6!"
  />
</template>
