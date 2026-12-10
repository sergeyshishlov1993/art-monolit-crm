<script setup lang="ts">
import type { Component } from "vue";
import { DialogDescription, DialogTitle } from "reka-ui";

// Шапка модалки как в референсе: плитка с иконкой, заголовок, подзаголовок. danger — красная плитка (удаление).
// Работает и в Dialog, и в AlertDialog (у обоих под капотом DialogRoot reka-ui).
defineProps<{ icon: Component; title: string; description?: string; danger?: boolean }>();
</script>

<template>
  <div class="flex items-start gap-3.5 pr-8 text-left">
    <span
      class="grid size-14 shrink-0 place-items-center rounded-2xl border"
      :class="danger ? 'bg-destructive/12 text-destructive border-destructive/20' : 'bg-secondary text-foreground'"
    >
      <component :is="icon" class="size-8" />
    </span>
    <div class="flex min-w-0 flex-col gap-1 pt-1.5">
      <DialogTitle class="text-lg leading-tight font-semibold">{{ title }}</DialogTitle>
      <DialogDescription v-if="description" class="text-muted-foreground text-sm">{{ description }}</DialogDescription>
    </div>
  </div>
</template>
