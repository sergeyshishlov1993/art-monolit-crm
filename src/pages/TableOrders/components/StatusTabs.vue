<script setup lang="ts">
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Статусы полосой сегментов, как в референсе: «Все» + каждый статус. Не влезает — прокрутка по горизонтали.
// ALL — «Все» (статус не выбран); dots — цветная точка статуса (классы status-<value> из main.css)
const ALL = "all";
defineProps<{ options: { label: string; value: string }[]; modelValue: string | null; dots?: boolean }>();
const emit = defineEmits<{ "update:modelValue": [value: string | null] }>();
</script>

<template>
  <Tabs
    :model-value="modelValue ?? ALL"
    class="min-w-0"
    @update:model-value="(v) => emit('update:modelValue', v === ALL ? null : String(v))"
  >
    <div class="status-tabs min-w-0 overflow-x-auto">
      <TabsList :aria-label="$t('Статус')">
        <TabsTrigger :value="ALL" class="h-full flex-none px-3.5">{{ $t("Все") }}</TabsTrigger>
        <TabsTrigger v-for="opt in options" :key="opt.value" :value="opt.value" class="h-full flex-none px-3.5">
          <span v-if="dots" class="status-dot size-2 rounded-full" :class="`status-${opt.value}`" />{{ $td(opt.label) }}
        </TabsTrigger>
      </TabsList>
    </div>
  </Tabs>
</template>

<style scoped>
.status-tabs {
  scrollbar-width: none;
}
.status-tabs::-webkit-scrollbar {
  display: none;
}
.status-dot {
  background: var(--pill);
}
</style>
