<script setup lang="ts">
import { ArrowLeftRight, CloseCircle, ExternalLink, PhoneCalling, Trash2, X } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import OfferButton from "@/components/Block/Offer/OfferButton.vue";
import PhoneLinks from "@/components/base/PhoneLinks.vue";
import type { PreOrderWithRelations } from "@/types/api";
import { formatUAH } from "@/utils/money";
import { variantSums } from "@/utils/variants";
import { avatarStyle, initial } from "@/pages/TableOrders/avatar";
import { useIntervalFn, useNow } from "@vueuse/core";
import { countdown } from "@/utils/countdown";
import { dateLocale, tr } from "@/i18n";

// Панель просчёта, как панель заказа: шапка, клиент, детали, итог, кнопки. Данные — те, что были в раскрытой строке.
defineProps<{ row: PreOrderWithRelations }>();
const emit = defineEmits<{ close: []; open: []; move: []; remove: []; reject: []; callback: [] }>();

const formatDate = (value: string) => new Date(value).toLocaleString(dateLocale, { year: "numeric", month: "long", day: "numeric" });
const now = useNow({ scheduler: (cb) => useIntervalFn(cb, 30_000) });
const callbackText = (at: string) =>
  tr("Перезвонить {0} · {1}", [new Date(at).toLocaleString(dateLocale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }), countdown(at, now.value.getTime())]);
const fullName = (row: PreOrderWithRelations) => [row.first_name, row.second_name].filter(Boolean).join(" ");
</script>

<template>
  <aside class="bg-card flex flex-col overflow-hidden rounded-2xl border" :aria-label="$t('Просчёт')">
    <section class="flex items-start gap-3 border-b p-5">
      <div class="min-w-0 flex-1">
        <h2 class="truncate text-2xl font-bold tracking-tight">{{ row.name || $t("Просчёт") }}</h2>
        <div class="mt-2 flex flex-wrap items-center gap-3">
          <span class="status-badge" :class="!row.isDraft ? 'is-ordered' : row.rejectedAt ? 'is-rejected' : 'is-draft'">
            {{ !row.isDraft ? $t("Заказан") : row.rejectedAt ? $t("Отказ") : $t("На этапе просчёта") }}
          </span>
          <span class="text-muted-foreground text-sm">{{ $t("Создан") }} {{ formatDate(row.createdAt) }}</span>
        </div>
      </div>
      <Button variant="outline" size="icon-lg" :aria-label="$t('Закрыть панель')" @click="emit('close')"><X class="size-6" /></Button>
    </section>

    <div class="flex-1 overflow-y-auto">
      <section class="border-b p-5">
        <div class="text-muted-foreground mb-3 text-sm">{{ $t("Клиент") }}</div>
        <div class="flex gap-3">
          <span class="grid size-11 shrink-0 place-items-center rounded-full text-base font-semibold text-white" :style="avatarStyle(fullName(row))">
            {{ initial(fullName(row)) }}
          </span>
          <div class="min-w-0 text-sm leading-6">
            <div class="text-base font-semibold">{{ fullName(row) || "—" }}</div>
            <div class="text-muted-foreground">{{ row.phone || "—" }}</div>
            <PhoneLinks :phone="row.phone" class="mt-1.5" />
          </div>
        </div>
      </section>

      <section class="border-b p-5">
        <div class="text-muted-foreground mb-3 text-sm">{{ $t("Детали просчёта") }}</div>
        <dl class="grid grid-cols-[120px_1fr] gap-x-4 gap-y-2.5 text-sm">
          <dt class="text-muted-foreground">{{ $t("Название") }}</dt>
          <dd>{{ row.name || "—" }}</dd>
          <template v-if="row.isDraft && row.rejectedAt">
            <dt class="text-muted-foreground">{{ $t("Причина отказа") }}</dt>
            <dd>{{ $td(row.rejectReason) }}<span v-if="row.rejectComment" class="text-muted-foreground block">{{ row.rejectComment }}</span></dd>
          </template>
        </dl>
      </section>

      <section class="p-5">
        <dl v-if="variantSums(row).length > 1" class="flex flex-col gap-2">
          <div v-for="v in variantSums(row)" :key="v.variant" class="flex items-baseline justify-between">
            <dt class="text-muted-foreground">{{ v.label }}</dt>
            <dd class="text-success text-xl font-bold tabular-nums">{{ formatUAH(v.total) }}</dd>
          </div>
        </dl>
        <div v-else class="flex items-baseline justify-between">
          <span class="text-muted-foreground">{{ $t("Цена") }}</span>
          <span class="text-success text-2xl font-bold tabular-nums">{{ formatUAH(row.totalPrice) }}</span>
        </div>
      </section>
    </div>

    <section class="grid grid-cols-2 gap-3 border-t p-5">
      <Button variant="outline" class="h-11" @click="emit('open')"><ExternalLink />{{ $t("Открыть") }}</Button>
      <Button variant="outline" class="text-destructive hover:text-destructive h-11" @click="emit('remove')"><Trash2 />{{ $t("Удалить") }}</Button>
      <OfferButton :pre-order-id="row.id" class="col-span-2 h-11" />
      <Button v-if="row.isDraft" variant="outline" class="col-span-2 h-11" @click="emit('callback')">
        <PhoneCalling />{{ row.callbackAt ? callbackText(row.callbackAt) : $t("Перезвонить") }}
      </Button>
      <Button v-if="row.isDraft" variant="outline" class="col-span-2 h-11" @click="emit('reject')">
        <CloseCircle />{{ row.rejectedAt ? $t("Изменить отказ") : $t("Отказ") }}
      </Button>
      <Button class="col-span-2 h-11" :disabled="!row.isDraft" @click="emit('move')">
        <ArrowLeftRight />{{ row.isDraft ? $t("Внести в заказы") : $t("В заказах") }}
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
.is-rejected {
  --pill: var(--destructive);
}
</style>
