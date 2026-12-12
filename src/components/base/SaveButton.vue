<script setup lang="ts">
import { BookmarkCircle } from "@/lib/icons";
import IconButton from "@/components/base/IconButton.vue";

// «Сохранить» в строке таблицы: зелёная закладка в круге на белом фоне, размер как у корзины рядом, с подсказкой.
// Без изменений в строке — неактивна, но выглядит так же (не бледнеет). Клик — на саму кнопку.
defineProps<{ changed?: boolean }>();
</script>

<template>
  <IconButton
    :icon="BookmarkCircle"
    label="Сохранить изменения"
    :disabled="!changed"
    class="text-green-600! disabled:opacity-100 [&_svg]:rounded-full [&_svg]:bg-white"
  />
</template>
