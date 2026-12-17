<script setup lang="ts">
import { Loader2, X } from "@/lib/icons";
import { Button } from "@/components/ui/button";

// Панель под таблицей (сверху она сдвигала бы строки): сколько строк отмечено и что с ними можно сделать (кнопки — в слоте)
defineProps<{ count: number; busy?: boolean }>();
const emit = defineEmits<{ clear: [] }>();
</script>

<template>
  <div v-if="count" class="bg-popover flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2" role="region" :aria-label="$t('Отмеченные строки')">
    <span class="text-sm" aria-live="polite">{{ $t("Выбрано:") }} <b class="font-semibold tabular-nums">{{ count }}</b></span>
    <div class="btn-row flex gap-2 sm:contents">
      <slot />
      <Button variant="ghost" size="sm" :disabled="busy" @click="emit('clear')"><X />{{ $t("Снять все") }}</Button>
    </div>
    <Loader2 v-if="busy" class="size-4 animate-spin" />
  </div>
</template>
