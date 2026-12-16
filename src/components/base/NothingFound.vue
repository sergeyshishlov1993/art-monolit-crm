<script setup lang="ts">
import { Button } from "@/components/ui/button";

// Поиск или фильтры ничего не нашли: сообщение и сразу под ним сброс
const emit = defineEmits<{ reset: [] }>();
</script>

<template>
  <div class="text-muted-foreground flex flex-col items-center gap-3 text-center">
    {{ $t("Ничего не найдено") }}
    <Button variant="outline" size="sm" @click="emit('reset')">{{ $t("Сбросить") }}</Button>
  </div>
</template>
