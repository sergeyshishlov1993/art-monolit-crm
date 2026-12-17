<script setup lang="ts">
import { computed, ref } from "vue";
import type { Component } from "vue";
import type { RouteLocationRaw } from "vue-router";
import { Button } from "@/components/ui/button";

// Блок главной: заголовок со ссылкой на раздел, число и строки; длинный список раскрывается.
export interface HomeRow {
  id: string;
  title: string;
  text?: string;
  note?: string;
  warn?: boolean;
  to?: RouteLocationRaw; // нет права открыть — строка без ссылки
}
const props = defineProps<{ title: string; icon: Component; to: string; rows: HomeRow[] }>();
const SHORT = 5;
const all = ref(false);
const shown = computed(() => (all.value ? props.rows : props.rows.slice(0, SHORT)));
</script>

<template>
  <section class="bg-card flex flex-col gap-3 rounded-2xl border p-4">
    <h3 class="font-medium">
      <RouterLink :to="to" class="flex items-center gap-2 hover:underline">
        <component :is="icon" class="text-muted-foreground size-5 shrink-0" />{{ title }}
        <span class="bg-secondary text-muted-foreground ml-auto rounded-full px-2.5 py-0.5 text-sm tabular-nums">{{ rows.length }}</span>
      </RouterLink>
    </h3>
    <p v-if="!rows.length" class="text-muted-foreground text-sm">{{ $t("Сейчас ничего нет") }}</p>
    <ul v-else class="flex flex-col gap-1 text-sm">
      <li v-for="row in shown" :key="row.id" class="hover:bg-muted/60 -mx-2 flex items-center gap-2 rounded-lg px-2">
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
    <Button v-if="rows.length > SHORT" variant="ghost" size="sm" class="self-start" @click="all = !all">
      {{ all ? $t("Свернуть") : $t("Показать все: {0}", [rows.length]) }}
    </Button>
  </section>
</template>
