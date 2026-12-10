<script setup lang="ts">
import type { TabsListProps } from "reka-ui"
import type { HTMLAttributes } from "vue"
import { reactiveOmit } from "@vueuse/core"
import { cn } from "@/lib/utils"
import { TabsIndicator, TabsList } from "reka-ui"

const props = defineProps<TabsListProps & { class?: HTMLAttributes["class"] }>()

const delegatedProps = reactiveOmit(props, "class")
</script>

<template>
  <TabsList
    data-slot="tabs-list"
    v-bind="delegatedProps"
    :class="cn(
      'bg-secondary text-muted-foreground relative inline-flex h-11 w-fit items-center justify-center gap-1 rounded-xl border p-1',
      props.class,
    )"
  >
    <!-- подложка активного таба плавно переезжает к выбранному (позицию и ширину отдаёт reka-ui) -->
    <TabsIndicator
      class="absolute inset-y-1 left-0 w-(--reka-tabs-indicator-size) translate-x-(--reka-tabs-indicator-position) rounded-lg bg-card shadow-sm transition-[width,translate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] dark:bg-white/10"
    />
    <slot />
  </TabsList>
</template>
