<script setup lang="ts">
import type { Component } from "vue";

// Карточка-секция формы: заголовок с плиткой-иконкой (необязательный) и содержимое
defineProps<{ icon?: Component; title?: string; hint?: string }>();
</script>

<template>
  <section class="bg-muted rounded-[18px] border p-5 sm:p-6">
    <div v-if="title" class="mb-4 flex items-center gap-3" :class="$slots.aside && 'flex-wrap'">
      <span v-if="icon" class="bg-secondary text-foreground grid size-9 shrink-0 place-items-center rounded-lg border">
        <component :is="icon" class="size-5" />
      </span>
      <div class="min-w-0">
        <h3 class="text-[15px] leading-tight font-semibold">{{ title }}</h3>
        <p v-if="hint" class="text-muted-foreground mt-0.5 text-xs">{{ hint }}</p>
      </div>
      <slot name="aside" />
    </div>
    <slot />
  </section>
</template>
