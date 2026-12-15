<script setup lang="ts">
import { Wallet } from "@/lib/icons";

// Карточка «Итог» как в референсе: строки сумм, разделитель, крупный итог зелёным, кнопки на всю ширину.
// На ≥1280px прилипает к верху в правой колонке.
defineProps<{ total: string }>();
</script>

<template>
  <aside class="bg-muted flex w-full flex-col gap-4 self-start rounded-[18px] border p-5 sm:p-6 xl:sticky xl:top-4">
    <div class="flex items-center gap-3">
      <span class="bg-secondary text-foreground grid size-9 shrink-0 place-items-center rounded-lg border">
        <Wallet class="size-5" />
      </span>
      <h3 class="text-[15px] leading-tight font-semibold">{{ $t("Итог") }}</h3>
    </div>

    <div v-if="$slots.default" class="flex flex-col gap-3 text-sm">
      <slot />
    </div>

    <div class="flex items-end justify-between gap-3 border-t pt-4">
      <span class="text-muted-foreground text-sm">{{ $t("Итого") }}</span>
      <span class="text-success text-[28px] leading-none font-semibold tabular-nums">{{ total }} ₴</span>
    </div>

    <div class="flex flex-col gap-2">
      <slot name="actions" />
    </div>
  </aside>
</template>
