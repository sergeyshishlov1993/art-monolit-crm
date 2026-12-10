<script setup lang="ts">
import type { Component } from "vue";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// Круглая кнопка-иконка с подсказкой (замена q-btn flat round + q-tooltip). label — и подсказка, и aria-label.
defineProps<{ icon: Component; label: string; danger?: boolean; disabled?: boolean }>();
// клики и прочие атрибуты — на саму кнопку
defineOptions({ inheritAttrs: false });
</script>

<template>
  <Tooltip>
    <TooltipTrigger as-child>
      <!-- span: подсказка видна и у неактивной кнопки -->
      <span class="inline-flex">
        <Button
          variant="ghost"
          size="icon-sm"
          class="rounded-full"
          :class="danger ? 'text-destructive hover:text-destructive hover:bg-destructive/10' : 'text-muted-foreground hover:text-foreground'"
          :aria-label="label"
          :disabled="disabled"
          v-bind="$attrs"
        >
          <component :is="icon" />
        </Button>
      </span>
    </TooltipTrigger>
    <TooltipContent>{{ label }}</TooltipContent>
  </Tooltip>
</template>
