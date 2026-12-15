<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import DialogHead from "@/components/base/DialogHead.vue";
import { ArrowLeftRight } from "@/lib/icons";
import type { PreOrderWithRelations } from "@/types/api";
import { formatUAH } from "@/utils/money";
import { rowsTotal, variantSums } from "@/utils/variants";

// Просчёт с несколькими вариантами: какие из них переносим. Выбранные попадут в один заказ.
const props = defineProps<{ row: PreOrderWithRelations | null }>();
const emit = defineEmits<{ close: []; move: [row: PreOrderWithRelations, variants: number[]] }>();

const items = computed(() => (props.row ? variantSums(props.row) : []));
const chosen = ref<number[]>([]);
watch(() => props.row, () => (chosen.value = []));
const toggle = (n: number, on: boolean) => (chosen.value = items.value.map((v) => v.variant).filter((x) => (x === n ? on : chosen.value.includes(x))));
const total = computed(() => rowsTotal(items.value.filter((v) => chosen.value.includes(v.variant)).map((v) => ({ price: v.total }))));
</script>

<template>
  <Dialog :open="!!row" @update:open="(open) => !open && emit('close')">
    <DialogContent class="sm:max-w-md">
      <DialogHead :icon="ArrowLeftRight" :title="$t('Внести в заказы')" :description="$t('Отметьте, что выбрал клиент. Отмеченные варианты попадут в один заказ.')" />
      <div class="flex flex-col gap-2">
        <label v-for="v in items" :key="v.variant" class="flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm">
          <Checkbox :model-value="chosen.includes(v.variant)" @update:model-value="(on) => toggle(v.variant, on === true)" />
          <span class="flex-1">{{ v.label }}</span>
          <span class="font-medium tabular-nums">{{ formatUAH(v.total) }}</span>
        </label>
      </div>
      <p class="text-muted-foreground text-xs">{{ $t("Просчёт переносится один раз: остальные варианты в заказ уже не внести.") }}</p>
      <DialogFooter>
        <Button :disabled="!chosen.length" @click="emit('move', row!, chosen)">{{ $t("Создать заказ") }}<template v-if="chosen.length"> · {{ formatUAH(total) }}</template></Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
