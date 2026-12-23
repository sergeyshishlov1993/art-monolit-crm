<script setup lang="ts">
import { Calculator, ExternalLink, X } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import PhoneLinks from "@/components/base/PhoneLinks.vue";
import SiteThumb from "@/components/base/SiteThumb.vue";
import { avatarStyle, initial } from "@/pages/TableOrders/avatar";
import { dateLocale } from "@/i18n";
import { CITY_LABELS, STATUS_COLORS, STATUS_LABELS, type SiteLeadPatch, type SiteLeadRow } from "../leads";

// Панель заявки с сайта, как панель просчёта: шапка, клиент, запрос, статус и комментарий, кнопка просчёта.
defineProps<{ row: SiteLeadRow; saving: boolean }>();
const emit = defineEmits<{ close: []; save: [patch: SiteLeadPatch]; createPreOrder: []; openPreOrder: [] }>();

const formatDate = (value: string) => new Date(value).toLocaleString(dateLocale, { dateStyle: "long", timeStyle: "short" });
const valueOf = (e: Event) => (e.target as HTMLTextAreaElement).value;
</script>

<template>
  <aside class="bg-card flex flex-col overflow-hidden rounded-2xl border" :aria-label="$t('Заявка')">
    <section class="flex items-start gap-3 border-b p-5">
      <div class="min-w-0 flex-1">
        <h2 class="truncate text-2xl font-bold tracking-tight">{{ $t("Заявка") }} №{{ row.number }}</h2>
        <div class="mt-2 flex flex-wrap items-center gap-3">
          <span class="status-badge" :style="{ '--pill': STATUS_COLORS[row.status] }">{{ STATUS_LABELS[row.status] ?? row.status }}</span>
          <span class="text-muted-foreground text-sm">{{ formatDate(row.createdAt) }}</span>
        </div>
      </div>
      <Button variant="outline" size="icon-lg" :aria-label="$t('Закрыть панель')" @click="emit('close')"><X class="size-6" /></Button>
    </section>

    <div class="flex-1 overflow-y-auto">
      <section class="border-b p-5">
        <div class="text-muted-foreground mb-3 text-sm">{{ $t("Клиент") }}</div>
        <div class="flex gap-3">
          <span class="grid size-11 shrink-0 place-items-center rounded-full text-base font-semibold text-white" :style="avatarStyle(row.name)">
            {{ initial(row.name) }}
          </span>
          <div class="min-w-0 text-sm leading-6">
            <div class="text-base font-semibold">{{ row.name || "—" }}</div>
            <div class="text-muted-foreground">{{ row.phone || "—" }}</div>
            <PhoneLinks :phone="row.phone" class="mt-1.5" />
          </div>
        </div>
      </section>

      <section class="border-b p-5">
        <div class="text-muted-foreground mb-3 text-sm">{{ $t("Запрос") }}</div>
        <div v-if="row.productTitle" class="mb-3 flex items-center gap-3">
          <SiteThumb :image-url="row.productImageUrl" :title="row.productTitle" />
          <span class="font-medium">{{ row.productTitle }}</span>
        </div>
        <p v-if="row.message" class="text-sm whitespace-pre-line">{{ row.message }}</p>
        <dl class="mt-3 grid grid-cols-[120px_1fr] gap-x-4 gap-y-2.5 text-sm">
          <dt class="text-muted-foreground">{{ $t("Город") }}</dt>
          <dd>{{ row.city ? (CITY_LABELS[row.city] ?? row.city) : "—" }}</dd>
          <dt class="text-muted-foreground">{{ $t("Реклама") }}</dt>
          <dd>{{ [row.utmSource, row.utmCampaign].filter(Boolean).join(" / ") || "—" }}</dd>
        </dl>
      </section>

      <section class="flex flex-col gap-3 p-5">
        <div class="text-muted-foreground text-sm">{{ $t("Статус") }}</div>
        <Select :model-value="row.status" :disabled="saving" @update:model-value="(v) => emit('save', { status: String(v) })">
          <SelectTrigger class="lead-status w-full" :style="{ '--pill': STATUS_COLORS[row.status] }" :aria-label="$t('Статус заявки')"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem v-for="(label, key) in STATUS_LABELS" :key="key" :value="key">{{ label }}</SelectItem>
          </SelectContent>
        </Select>
        <!-- Причина отказа необязательна, видна только при отказе -->
        <Textarea
          v-if="row.status === 'REJECTED'"
          :model-value="row.rejectReason ?? ''"
          :placeholder="$t('Причина отказа')"
          :aria-label="$t('Причина отказа')"
          @change="(e: Event) => emit('save', { rejectReason: valueOf(e) })"
        />
        <div class="text-muted-foreground mt-2 text-sm">{{ $t("Комментарий") }}</div>
        <Textarea
          :model-value="row.adminComment ?? ''"
          :placeholder="$t('Комментарий')"
          :aria-label="$t('Комментарий к заявке')"
          @change="(e: Event) => emit('save', { adminComment: valueOf(e) })"
        />
      </section>
    </div>

    <section class="border-t p-5">
      <Button v-if="row.preOrderId" variant="outline" class="h-11 w-full" @click="emit('openPreOrder')"><ExternalLink />{{ $t("Открыть просчёт") }}</Button>
      <Button v-else class="h-11 w-full" @click="emit('createPreOrder')"><Calculator />{{ $t("Создать просчёт") }}</Button>
    </section>
  </aside>
</template>

<style scoped>
/* Статус заявки подсвечен цветом, как бейдж статуса */
.lead-status {
  background: color-mix(in srgb, var(--pill) 16%, transparent);
  border-color: color-mix(in srgb, var(--pill) 35%, transparent);
  color: color-mix(in srgb, var(--pill) 80%, var(--foreground));
  font-weight: 600;
}
</style>
