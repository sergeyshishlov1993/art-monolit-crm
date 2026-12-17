<script setup lang="ts">
import { computed, ref } from "vue";
import type { Component } from "vue";
import type { RouteLocationRaw } from "vue-router";
import DialogHead from "@/components/base/DialogHead.vue";
import NothingFound from "@/components/base/NothingFound.vue";
import SearchInput from "@/components/base/SearchInput.vue";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import HomeRows from "./HomeRows.vue";

// Блок главной: заголовок со ссылкой на раздел, число и первые строки; весь список — в окне с поиском.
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
const open = ref(false);
const search = ref("");
const found = computed(() => {
  const q = search.value.trim().toLowerCase();
  return props.rows.filter((r) => `${r.title} ${r.text ?? ""}`.toLowerCase().includes(q));
});
function showAll() {
  search.value = "";
  open.value = true;
}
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
    <HomeRows v-else :rows="rows.slice(0, SHORT)">
      <template #action="{ id }"><slot name="action" :id="id" /></template>
    </HomeRows>
    <Button v-if="rows.length > SHORT" variant="ghost" size="sm" class="self-start" @click="showAll">
      {{ $t("Показать все: {0}", [rows.length]) }}
    </Button>

    <Dialog v-model:open="open">
      <DialogContent class="top-[10vh] translate-y-0 sm:max-w-lg">
        <DialogHead :icon="icon" :title="title" />
        <div class="flex min-w-0 flex-col gap-3">
          <SearchInput v-model="search" :placeholder="$t('Поиск: номер или название')" class="sm:w-full" />
          <div class="max-h-[55dvh] overflow-y-auto px-2">
            <HomeRows v-if="found.length" :rows="found">
              <template #action="{ id }"><slot name="action" :id="id" /></template>
            </HomeRows>
            <NothingFound v-else class="py-4 text-sm" @reset="search = ''" />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  </section>
</template>
