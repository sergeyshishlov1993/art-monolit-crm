<script setup lang="ts">
import { Filter, X } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// Квадратная кнопка «Фильтры» с панелью; count — сколько фильтров (кроме статуса) выбрано, показывается на кнопке
defineProps<{ count: number }>();
const emit = defineEmits<{ reset: [] }>();
const open = defineModel<boolean>("open", { default: false });
</script>

<template>
  <Popover v-model:open="open">
    <Tooltip>
      <TooltipTrigger as-child>
        <PopoverTrigger as-child>
          <Button variant="outline" size="icon-lg" class="relative shrink-0 rounded-xl" :aria-label="$t('Фильтры')">
            <Filter />
            <span
              v-if="count"
              class="bg-success absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full text-[11px] font-semibold text-black tabular-nums"
            >
              {{ count }}
            </span>
          </Button>
        </PopoverTrigger>
      </TooltipTrigger>
      <TooltipContent>{{ $t("Фильтры") }}</TooltipContent>
    </Tooltip>
    <PopoverContent align="end" class="w-[320px] rounded-2xl p-0">
      <div class="flex items-center justify-between border-b px-4 py-3">
        <span class="font-semibold">{{ $t("Фильтры") }}</span>
        <Button v-if="count" variant="ghost" size="sm" class="text-destructive hover:text-destructive -mr-2" @click="emit('reset')">
          <X class="size-5" />{{ $t("Сбросить") }}
        </Button>
      </div>
      <div class="flex flex-col gap-4 p-4">
        <slot />
      </div>
    </PopoverContent>
  </Popover>
</template>
