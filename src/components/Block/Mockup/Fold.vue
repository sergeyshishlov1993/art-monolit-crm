<script setup lang="ts">
import { ChevronDown } from "@/lib/icons";

// Свёрнутый блок настроек: строка-заголовок со счётчиком, по клику раскрывается.
defineProps<{ title: string; hint?: string }>();
const open = defineModel<boolean>("open", { default: false });
</script>

<template>
  <section class="bg-muted/30 rounded-xl text-sm">
    <button
      type="button"
      class="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left"
      :aria-expanded="open"
      @click="open = !open"
    >
      <span class="min-w-0 truncate">{{ title }}<span v-if="hint" class="text-muted-foreground"> · {{ hint }}</span></span>
      <ChevronDown class="size-4 shrink-0 transition-transform duration-200" :class="open && 'rotate-180'" />
    </button>
    <div v-show="open" class="flex flex-col gap-2 px-3 pb-3">
      <slot />
    </div>
  </section>
</template>
