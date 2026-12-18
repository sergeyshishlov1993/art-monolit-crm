<script setup lang="ts">
import { Search, X } from "@/lib/icons";
import { Input } from "@/components/ui/input";

// Поле поиска в панели страницы: иконка слева, крестик очистки справа
defineProps<{ placeholder: string }>();
const model = defineModel<string | null>();
</script>

<template>
  <div class="search-box relative w-full sm:w-[320px]">
    <Search class="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
    <Input v-model="model as string" class="pr-9 pl-9" :placeholder="placeholder" :aria-label="placeholder" />
    <button
      v-if="model"
      type="button"
      class="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 grid size-6 -translate-y-1/2 place-items-center rounded-md"
      :aria-label="$t('Очистить поиск')"
      @click="model = ''"
    >
      <X class="size-5" />
    </button>
  </div>
</template>
