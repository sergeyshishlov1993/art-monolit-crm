<script setup lang="ts">
import type { TabsRootEmits, TabsRootProps } from "reka-ui"
import type { HTMLAttributes } from "vue"
import { nextTick, ref, watch } from "vue"
import { reactiveOmit, unrefElement } from "@vueuse/core"
import { cn } from "@/lib/utils"
import { TabsRoot, useForwardPropsEmits } from "reka-ui"

const props = defineProps<TabsRootProps & { class?: HTMLAttributes["class"] }>()
const emits = defineEmits<TabsRootEmits>()

const delegatedProps = reactiveOmit(props, "class")
const forwarded = useForwardPropsEmits(delegatedProps, emits)

// Направление смены таба для анимации контента (.tab-enter-from в main.css): правее — контент приходит справа, левее — слева
const root = ref()
const activeLeft = () =>
  (unrefElement(root) as HTMLElement | undefined)?.querySelector<HTMLElement>("[role=tab][data-state=active]")
    ?.offsetLeft ?? 0
watch(
  () => props.modelValue,
  () => {
    const from = activeLeft()
    nextTick(() => document.documentElement.style.setProperty("--tab-dir", activeLeft() < from ? "-1" : "1"))
  },
)
</script>

<template>
  <TabsRoot
    ref="root"
    v-slot="slotProps"
    data-slot="tabs"
    v-bind="forwarded"
    :class="cn('flex flex-col gap-2', props.class)"
  >
    <slot v-bind="slotProps" />
  </TabsRoot>
</template>
