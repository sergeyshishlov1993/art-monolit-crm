<script setup lang="ts">
import { BookmarkCircle } from "@/lib/icons";
import IconButton from "@/components/base/IconButton.vue";

// «Сохранить» в строке таблицы: зелёная закладка в круге на белой плашке, с подсказкой.
// Без изменений в строке — бледная и неактивная. Клик — на саму кнопку.
defineProps<{ changed?: boolean }>();
</script>

<template>
  <IconButton
    :icon="BookmarkCircle"
    label="Сохранить изменения"
    :disabled="!changed"
    class="rounded-lg! bg-white! text-green-600! hover:bg-white/90! [&_svg]:size-5!"
  />
</template>
