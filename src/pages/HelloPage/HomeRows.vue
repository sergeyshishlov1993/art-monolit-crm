<script setup lang="ts">
import type { HomeRow } from "./HomeBlock.vue";

// Строки блока главной: одинаковые в самом блоке и в окне полного списка.
defineProps<{ rows: HomeRow[] }>();
</script>

<template>
  <ul class="flex flex-col gap-1 text-sm">
    <li v-for="row in rows" :key="row.id" class="hover:bg-muted/60 -mx-2 flex items-center gap-2 rounded-lg px-2">
      <component :is="row.to ? 'RouterLink' : 'div'" :to="row.to" class="flex min-w-0 flex-1 items-center gap-3 py-1.5">
        <span class="min-w-0 flex-1">
          <span class="block truncate font-medium">{{ row.title }}</span>
          <span v-if="row.text" class="text-muted-foreground block truncate text-xs">{{ row.text }}</span>
        </span>
        <span v-if="row.note" class="shrink-0 tabular-nums" :class="row.warn ? 'text-destructive' : 'text-muted-foreground'">{{ row.note }}</span>
      </component>
      <slot name="action" :id="row.id" />
    </li>
  </ul>
</template>
