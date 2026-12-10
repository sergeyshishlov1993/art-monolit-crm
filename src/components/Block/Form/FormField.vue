<script setup lang="ts">
import type { Component } from "vue";
import { Label } from "@/components/ui/label";

// Поле формы: подпись, иконка внутри поля слева, текст ошибки. Само поле — в слоте.
defineProps<{ id: string; label: string; icon: Component; error?: string }>();
</script>

<template>
  <div class="flex min-w-0 flex-col gap-2">
    <Label :for="id">{{ label }}</Label>
    <div class="relative [&_button]:pl-10 [&_input]:pl-10 [&_textarea]:pl-10">
      <component :is="icon" class="text-muted-foreground pointer-events-none absolute top-2.5 left-3 z-[1] size-5" />
      <slot />
    </div>
    <p v-if="error" class="text-destructive text-xs">{{ error }}</p>
  </div>
</template>
