<script setup lang="ts">
import { computed } from "vue";
import { ExternalLink, Package, RefreshCw, Trash2, X } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import type { OrderListRow } from "@/stores/Orders";
import { formatUAH, toNumber } from "@/utils/money";
import PhoneLinks from "@/components/base/PhoneLinks.vue";
import OrderDates from "@/components/Block/Order/OrderDates.vue";
import { avatarStyle, initial } from "../avatar";
import { hasShortage } from "@/utils/shortage";
import { dateLocale } from "@/i18n";

// Панель заказа по структуре референса: шапка, клиент, детали, итог, кнопки.
// Только поля, которые уже есть в строке списка.
const props = defineProps<{ row: OrderListRow; statusLabel: string; statusClass: string; canManage: boolean }>();
const emit = defineEmits<{ close: []; open: []; manage: [] }>();

const clientName = computed(() => [props.row.first_name, props.row.second_name].filter(Boolean).join(" "));
const formatDate = (value: string) =>
  new Date(value).toLocaleString(dateLocale, { year: "numeric", month: "long", day: "numeric" });
</script>

<template>
  <aside class="bg-card flex flex-col overflow-hidden rounded-2xl border" :aria-label="$t('Заказ')">
    <section class="flex items-start gap-3 border-b p-5">
      <div class="min-w-0 flex-1">
        <h2 class="text-2xl font-bold tracking-tight">{{ $t("Заказ #") }}{{ row.order_number || "—" }}</h2>
        <div class="mt-2 flex flex-wrap items-center gap-3">
          <span class="status-badge" :class="statusClass">{{ statusLabel }}</span>
          <span v-if="hasShortage(row)" class="text-warning text-sm font-medium">{{ $t("Есть позиции не в наличии") }}</span>
          <span v-if="row.archivedAt" class="text-muted-foreground text-sm">{{ $t("В архиве") }}</span>
          <span class="text-muted-foreground text-sm">{{ $t("Создан") }} {{ formatDate(row.createdAt) }}</span>
        </div>
      </div>
      <Button variant="outline" size="icon-lg" :aria-label="$t('Закрыть панель')" @click="emit('close')"><X class="size-6" /></Button>
    </section>

    <div class="flex-1 overflow-y-auto">
      <section class="border-b p-5">
        <div class="text-muted-foreground mb-3 text-sm">{{ $t("Клиент") }}</div>
        <div class="flex gap-3">
          <span class="grid size-11 shrink-0 place-items-center rounded-full text-base font-semibold text-white" :style="avatarStyle(clientName)">{{ initial(clientName) }}</span>
          <div class="min-w-0 text-sm leading-6">
            <div class="text-base font-semibold">{{ clientName || "—" }}</div>
            <div class="text-muted-foreground">{{ row.phone || "—" }}</div>
            <PhoneLinks :phone="row.phone" class="my-1.5" />
            <div class="text-muted-foreground">{{ row.address || "—" }}</div>
          </div>
        </div>
      </section>

      <section class="border-b p-5">
        <div class="text-muted-foreground mb-3 text-sm">{{ $t("Детали заказа") }}</div>
        <dl class="grid grid-cols-[120px_1fr] gap-x-4 gap-y-2.5 text-sm">
          <dt class="text-muted-foreground">{{ $t("Название") }}</dt><dd>{{ row.name || "—" }}</dd>
          <dt class="text-muted-foreground">{{ $t("Источник") }}</dt><dd>{{ $td(row.source) || "—" }}</dd>
          <dt class="text-muted-foreground">{{ $t("Магазин") }}</dt><dd>{{ row.storeAddress || "—" }}</dd>
          <dt class="text-muted-foreground">{{ $t("Сроки") }}</dt><dd><OrderDates :order="row" empty="—" /></dd>
          <dt class="text-muted-foreground">{{ $t("Комментарий") }}</dt><!-- длинный комментарий обрезается до 3 строк; полностью — на странице заказа -->
          <dd class="line-clamp-3 break-words whitespace-pre-line">{{ row.comment || "—" }}</dd>
        </dl>
      </section>

      <section class="p-5">
        <dl class="grid grid-cols-[1fr_auto] gap-y-2.5 text-sm">
          <template v-if="toNumber(row.sale) > 0">
            <dt class="text-muted-foreground">{{ $t("Скидка") }}</dt><dd class="text-right tabular-nums">−{{ formatUAH(row.sale) }}</dd>
          </template>
          <dt class="text-muted-foreground">{{ $t("Предоплата") }}</dt><dd class="text-right tabular-nums">{{ formatUAH(row.prepayment) }}</dd>
          <dt class="text-muted-foreground">{{ $t("Остаток") }}</dt><dd class="text-right tabular-nums">{{ formatUAH(row.pay) }}</dd>
        </dl>
        <div class="mt-4 flex items-baseline justify-between border-t pt-4">
          <span class="text-muted-foreground">{{ $t("Итого") }}</span>
          <span class="text-success text-2xl font-bold tabular-nums">{{ formatUAH(row.totalPrice) }}</span>
        </div>
      </section>
    </div>

    <section class="flex gap-3 border-t p-5">
      <Button variant="outline" class="h-11 flex-1" @click="emit('open')"><ExternalLink />{{ $t("Открыть заказ") }}</Button>
      <Button v-if="canManage" variant="outline" class="h-11 flex-1" @click="emit('manage')">
        <component :is="row.isDraft ? Trash2 : row.archivedAt ? RefreshCw : Package" />
        {{ row.isDraft ? $t("Удалить") : row.archivedAt ? $t("Восстановить") : $t("В архив") }}
      </Button>
    </section>
  </aside>
</template>
