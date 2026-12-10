<script setup lang="ts">
import { ArrowLeftRight, ExternalLink, Trash2, X } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import type { PreOrderWithRelations } from "@/types/api";
import { formatUAH } from "@/utils/money";
import { avatarStyle, initial } from "@/pages/TableOrders/avatar";

// Панель просчёта, как панель заказа: шапка, клиент, детали, итог, кнопки. Данные — те, что были в раскрытой строке.
defineProps<{ row: PreOrderWithRelations }>();
const emit = defineEmits<{ close: []; open: []; move: []; remove: [] }>();

const formatDate = (value: string) => new Date(value).toLocaleString("ru-RU", { year: "numeric", month: "long", day: "numeric" });
const fullName = (row: PreOrderWithRelations) => [row.first_name, row.second_name].filter(Boolean).join(" ");
</script>

<template>
  <aside class="bg-card flex flex-col overflow-hidden rounded-2xl border" aria-label="Просчёт">
    <section class="flex items-start gap-3 border-b p-5">
      <div class="min-w-0 flex-1">
        <h2 class="truncate text-2xl font-bold tracking-tight">{{ row.name || "Просчёт" }}</h2>
        <div class="mt-2 flex flex-wrap items-center gap-3">
          <span class="status-badge" :class="row.isDraft ? 'is-draft' : 'is-ordered'">{{ row.isDraft ? "На этапе просчёта" : "Заказан" }}</span>
          <span class="text-muted-foreground text-sm">Создан {{ formatDate(row.createdAt) }}</span>
        </div>
      </div>
      <Button variant="outline" size="icon-lg" aria-label="Закрыть панель" @click="emit('close')"><X class="size-6" /></Button>
    </section>

    <div class="flex-1 overflow-y-auto">
      <section class="border-b p-5">
        <div class="text-muted-foreground mb-3 text-sm">Клиент</div>
        <div class="flex gap-3">
          <span class="grid size-11 shrink-0 place-items-center rounded-full text-base font-semibold text-white" :style="avatarStyle(fullName(row))">
            {{ initial(fullName(row)) }}
          </span>
          <div class="min-w-0 text-sm leading-6">
            <div class="text-base font-semibold">{{ fullName(row) || "—" }}</div>
            <div class="text-muted-foreground">{{ row.phone || "—" }}</div>
          </div>
        </div>
      </section>

      <section class="border-b p-5">
        <div class="text-muted-foreground mb-3 text-sm">Детали просчёта</div>
        <dl class="grid grid-cols-[120px_1fr] gap-x-4 gap-y-2.5 text-sm">
          <dt class="text-muted-foreground">Название</dt>
          <dd>{{ row.name || "—" }}</dd>
        </dl>
      </section>

      <section class="p-5">
        <div class="flex items-baseline justify-between">
          <span class="text-muted-foreground">Цена</span>
          <span class="text-success text-2xl font-bold tabular-nums">{{ formatUAH(row.totalPrice) }}</span>
        </div>
      </section>
    </div>

    <section class="grid grid-cols-2 gap-3 border-t p-5">
      <Button variant="outline" class="h-11" @click="emit('open')"><ExternalLink />Открыть</Button>
      <Button variant="outline" class="text-destructive hover:text-destructive h-11" @click="emit('remove')"><Trash2 />Удалить</Button>
      <Button class="col-span-2 h-11" :disabled="!row.isDraft" @click="emit('move')">
        <ArrowLeftRight />{{ row.isDraft ? "Внести в заказы" : "В заказах" }}
      </Button>
    </section>
  </aside>
</template>

<style scoped>
.is-draft {
  --pill: var(--warning);
}
.is-ordered {
  --pill: var(--success);
}
</style>
