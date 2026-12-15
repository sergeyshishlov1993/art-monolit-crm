<script setup lang="ts">
import { ExternalLink, Package, RefreshCw, Trash2, X } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import type { OrderListRow } from "@/stores/Orders";
import { formatUAH } from "@/utils/money";
import OrderDates from "@/components/Block/Order/OrderDates.vue";
import { avatarStyle, initial } from "../avatar";

// Панель заказа по структуре референса: шапка, клиент, детали, итог, кнопки.
// Только поля, которые уже есть в строке списка.
defineProps<{ row: OrderListRow; statusLabel: string; statusClass: string; canManage: boolean }>();
const emit = defineEmits<{ close: []; open: []; manage: [] }>();

const formatDate = (value: string) =>
  new Date(value).toLocaleString("ru-RU", { year: "numeric", month: "long", day: "numeric" });
</script>

<template>
  <aside class="bg-card flex flex-col overflow-hidden rounded-2xl border" aria-label="Заказ">
    <section class="flex items-start gap-3 border-b p-5">
      <div class="min-w-0 flex-1">
        <h2 class="text-2xl font-bold tracking-tight">Заказ #{{ row.order_number || "—" }}</h2>
        <div class="mt-2 flex flex-wrap items-center gap-3">
          <span class="status-badge" :class="statusClass">{{ statusLabel }}</span>
          <span v-if="row.archivedAt" class="text-muted-foreground text-sm">В архиве</span>
          <span class="text-muted-foreground text-sm">Создан {{ formatDate(row.createdAt) }}</span>
        </div>
      </div>
      <Button variant="outline" size="icon-lg" aria-label="Закрыть панель" @click="emit('close')"><X class="size-6" /></Button>
    </section>

    <div class="flex-1 overflow-y-auto">
      <section class="border-b p-5">
        <div class="text-muted-foreground mb-3 text-sm">Клиент</div>
        <div class="flex gap-3">
          <span class="grid size-11 shrink-0 place-items-center rounded-full text-base font-semibold text-white" :style="avatarStyle(row.first_name)">{{ initial(row.first_name) }}</span>
          <div class="min-w-0 text-sm leading-6">
            <div class="text-base font-semibold">{{ [row.first_name, row.second_name].filter(Boolean).join(" ") || "—" }}</div>
            <div class="text-muted-foreground">{{ row.phone || "—" }}</div>
            <div class="text-muted-foreground">{{ row.address || "—" }}</div>
          </div>
        </div>
      </section>

      <section class="border-b p-5">
        <div class="text-muted-foreground mb-3 text-sm">Детали заказа</div>
        <dl class="grid grid-cols-[120px_1fr] gap-x-4 gap-y-2.5 text-sm">
          <dt class="text-muted-foreground">Название</dt><dd>{{ row.name || "—" }}</dd>
          <dt class="text-muted-foreground">Источник</dt><dd>{{ row.source || "—" }}</dd>
          <dt class="text-muted-foreground">Магазин</dt><dd>{{ row.storeAddress || "—" }}</dd>
          <dt class="text-muted-foreground">Сроки</dt><dd><OrderDates :order="row" empty="—" /></dd>
          <dt class="text-muted-foreground">Комментарий</dt><!-- длинный комментарий обрезается до 3 строк; полностью — на странице заказа -->
          <dd class="line-clamp-3 break-words whitespace-pre-line">{{ row.comment || "—" }}</dd>
        </dl>
      </section>

      <section class="p-5">
        <dl class="grid grid-cols-[1fr_auto] gap-y-2.5 text-sm">
          <dt class="text-muted-foreground">Предоплата</dt><dd class="text-right tabular-nums">{{ formatUAH(row.prepayment) }}</dd>
          <dt class="text-muted-foreground">Остаток</dt><dd class="text-right tabular-nums">{{ formatUAH(row.pay) }}</dd>
        </dl>
        <div class="mt-4 flex items-baseline justify-between border-t pt-4">
          <span class="text-muted-foreground">Итого</span>
          <span class="text-success text-2xl font-bold tabular-nums">{{ formatUAH(row.totalPrice) }}</span>
        </div>
      </section>
    </div>

    <section class="flex gap-3 border-t p-5">
      <Button variant="outline" class="h-11 flex-1" @click="emit('open')"><ExternalLink />Открыть заказ</Button>
      <Button v-if="canManage" variant="outline" class="h-11 flex-1" @click="emit('manage')">
        <component :is="row.isDraft ? Trash2 : row.archivedAt ? RefreshCw : Package" />
        {{ row.isDraft ? "Удалить" : row.archivedAt ? "Восстановить" : "В архив" }}
      </Button>
    </section>
  </aside>
</template>
