<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { cn } from "@/lib/utils"

const props = defineProps<{
  class?: HTMLAttributes["class"]
}>()
</script>

<template>
  <div
    data-slot="alert-dialog-footer"
    :class="
      cn(
        '-mx-6 -mb-6 btn-row mt-2 flex gap-2 rounded-b-[22px] border-t bg-secondary/40 px-6 py-4 sm:justify-end',
        props.class,
      )
    "
  >
    <slot />
  </div>
</template>
