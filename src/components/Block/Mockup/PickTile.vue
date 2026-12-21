<script setup lang="ts">
import { Loader2 } from "@/lib/icons";

// Плитка картинки в списках конструктора: памятник или ресурс.
defineProps<{ name: string; imageUrl: string; active?: boolean; loading?: boolean }>();
</script>

<template>
  <button
    type="button"
    class="flex min-w-0 flex-col gap-1.5 rounded-xl border p-1.5 text-left text-xs transition-colors disabled:opacity-50"
    :class="active ? 'border-primary ring-primary/30 ring-2' : 'hover:border-foreground/30 border-transparent'"
  >
    <span class="bg-muted/50 relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg">
      <img :src="imageUrl" :alt="name" loading="lazy" class="max-h-full max-w-full object-contain" />
      <Loader2 v-if="loading" class="absolute size-6" />
    </span>
    <span class="line-clamp-2 leading-tight break-words">{{ name }}</span>
  </button>
</template>
