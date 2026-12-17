<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import BarChart from "@/components/Block/Charts/BarChart.vue";
import SalesPlan from "./SalesPlan.vue";
import { FileDownload, Hourglass } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { downloadExport, fetchAnalytics } from "@/services/ownerPanel";
import type { Analytics } from "@/services/ownerPanel";
import { formatMoney } from "@/utils/money";
import { tr } from "@/i18n";

// Аналитика владельца: сумма заказов (цена минус скидка, без отменённых) по месяцам, магазинам, источникам, статусам
// и менеджерам; получено (сумма оплат); маржа (минус закупка камня); просчёты и отказы; застрявшие заказы; план; расход на ИИ-фото. Продажа засчитана автору просчёта или тому, кто создал заказ.
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = new Date();
const monthsBack = (n: number) => iso(new Date(today.getFullYear(), today.getMonth() - n, 1));
const presets = [
  { label: tr("Этот месяц"), from: monthsBack(0), to: iso(today) },
  { label: tr("Прошлый месяц"), from: monthsBack(1), to: iso(new Date(today.getFullYear(), today.getMonth(), 0)) },
  { label: tr("3 месяца"), from: monthsBack(2), to: iso(today) },
  { label: tr("Год"), from: monthsBack(11), to: iso(today) },
  { label: tr("Всё время"), from: "2020-01-01", to: iso(today) }, // ponytail: CRM моложе 2020 года
];
const from = ref(presets[0].from);
const to = ref(presets[0].to);

const data = ref<Analytics | null>(null);
const loading = ref(false);
watch(
  [from, to],
  async () => {
    if (!from.value || !to.value || from.value > to.value) return;
    loading.value = true;
    try {
      data.value = await fetchAnalytics(from.value, to.value);
    } catch (error) {
      console.error("Ошибка загрузки аналитики:", error);
    } finally {
      loading.value = false;
    }
  },
  { immediate: true },
);

const uah = (v: number) => `${formatMoney(Math.round(v))} ₴`;
const usd = (v: number) => `$${v.toFixed(2)}`;
const count = (v: number) => String(Math.round(v));
const percent = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");
const MONTHS = [tr("янв"), tr("фев"), tr("мар"), tr("апр"), tr("май"), tr("июн"), tr("июл"), tr("авг"), tr("сен"), tr("окт"), tr("ноя"), tr("дек")];
const monthLabel = (m: string) => `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(2, 4)}`;

const tiles = computed(() => {
  const t = data.value?.totals;
  if (!t) return [];
  return [
    { label: tr("Сумма заказов"), value: uah(t.revenue) },
    { label: tr("Получено"), value: uah(t.received), hint: tr("оплачено полностью {0} из {1}", [t.paid, t.orders]) },
    { label: tr("Ждём оплату"), value: uah(t.awaiting) },
    { label: tr("Маржа"), value: uah(t.margin), hint: tr("закупка камня {0} · {1}", [uah(t.cost), percent(t.margin, t.revenue)]) },
    { label: tr("Заказов"), value: count(t.orders) },
    { label: tr("Средний чек"), value: uah(t.avgCheck) },
    { label: tr("ИИ-фото"), value: usd(t.aiCost), hint: tr("{0} шт.", [t.aiGenerations]) },
  ];
});
const calcTiles = computed(() => {
  const c = data.value?.calculations;
  if (!c) return [];
  return [
    { label: tr("Просчётов"), value: count(c.count) },
    { label: tr("Сумма просчётов"), value: uah(c.sum) },
    { label: tr("Стали заказами"), value: percent(c.converted, c.count), hint: tr("{0} из {1} · {2}", [c.converted, c.count, uah(c.convertedSum)]) },
    { label: tr("Отказов"), value: count(c.rejected), hint: percent(c.rejected, c.count) },
  ];
});
// Менеджеры без единой цифры за период не показываем.
const managers = computed(() =>
  (data.value?.managers ?? []).filter((m) => m.orders || m.calculations || m.aiGenerations).sort((a, b) => b.revenue - a.revenue),
);
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="p in presets"
          :key="p.label"
          type="button"
          class="rounded-lg px-3 py-1.5 text-sm transition-colors pointer-coarse:min-h-11"
          :class="from === p.from && to === p.to ? 'bg-primary text-primary-foreground' : 'bg-secondary hover:bg-accent'"
          @click="(from = p.from), (to = p.to)"
        >
          {{ p.label }}
        </button>
      </div>
      <div class="flex w-full items-center gap-2 text-sm sm:w-auto">
        <Input v-model="from" type="date" class="min-w-0 flex-1 sm:w-40 dark:[color-scheme:dark]" :aria-label="$t('Период с')" />
        —
        <Input v-model="to" type="date" class="min-w-0 flex-1 sm:w-40 dark:[color-scheme:dark]" :aria-label="$t('Период по')" />
      </div>
      <!-- Excel за выбранный период: заказы по дате создания, оплаты по дате оплаты -->
      <div class="btn-row flex flex-wrap gap-2">
        <Button variant="outline" size="sm" :disabled="!from || !to" @click="downloadExport(from, to, 'orders')"><FileDownload />{{ $t("Заказы в Excel") }}</Button>
        <Button variant="outline" size="sm" :disabled="!from || !to" @click="downloadExport(from, to, 'payments')"><FileDownload />{{ $t("Оплаты в Excel") }}</Button>
      </div>
    </div>

    <p v-if="!data" class="text-muted-foreground text-sm">{{ loading ? $t("Загружаем…") : $t("Нет данных") }}</p>
    <template v-else>
      <section v-if="data.stuck.length" class="border-warning/40 bg-warning/5 flex flex-col gap-3 rounded-2xl border p-4">
        <h3 class="flex items-center gap-2 font-medium">
          <Hourglass class="text-warning size-5" />{{ $t("Застряли:") }} {{ data.stuck.length }} ({{ $t("дольше") }} {{ data.stuckDays }} {{ $t("дн. в одном статусе)") }}
        </h3>
        <ul class="flex flex-col gap-1 text-sm">
          <li v-for="o in data.stuck" :key="o.id">
            <router-link :to="{ name: 'readOrder', query: { id: o.id } }" class="hover:bg-muted/60 -mx-2 flex flex-wrap items-center gap-x-3 rounded-lg px-2 py-1">
              <span class="font-medium">№{{ o.orderNumber.toUpperCase() }}</span>
              <span class="min-w-0 flex-1 truncate">{{ o.name || "—" }}</span>
              <span class="text-muted-foreground">{{ $td(o.status) }}</span>
              <span class="text-warning tabular-nums">{{ o.days }} {{ $t("дн.") }}</span>
            </router-link>
          </li>
        </ul>
        <p class="text-muted-foreground text-xs">{{ $t("Каждое утро этот список уходит в бот «Статусы заказов». Порог — в «Настройках».") }}</p>
      </section>

      <h2 class="text-lg font-semibold">{{ $t("Заказы") }}</h2>
      <!-- Семь плиток без дыр: 4 + 3 в ряд, на узком — последняя во всю ширину -->
      <div class="grid grid-cols-2 gap-3 xl:grid-cols-12" :class="loading && 'opacity-60'">
        <div
          v-for="(t, i) in tiles"
          :key="t.label"
          class="bg-card flex flex-col gap-1 rounded-2xl border p-4"
          :class="[i < 4 ? 'xl:col-span-3' : 'xl:col-span-4', i === 6 && 'col-span-2']"
        >
          <span class="text-muted-foreground text-xs">{{ t.label }}</span>
          <span class="text-2xl font-semibold tabular-nums">{{ t.value }}</span>
          <span v-if="t.hint" class="text-muted-foreground text-xs">{{ t.hint }}</span>
        </div>
      </div>

      <p class="text-muted-foreground -mt-2 text-xs">
        {{ $t("«Получено» — сумма оплат по заказам периода (вносятся в карточке заказа). Маржа — сумма заказов минус закупка камня со склада; работы и услуги — целиком в марже.") }} <template v-if="data.totals.uncosted">
          {{ $t("Без закупочной цены:") }} {{ data.totals.uncosted }} {{ $t("поз. (свой материал менеджера) — их закупка не вычтена.") }}</template>
      </p>
      <p v-if="!data.byStatus.length" class="text-muted-foreground text-sm">{{ $t("За этот период заказов нет.") }}</p>
      <div v-else-if="data.totals.orders" class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section v-if="data.byMonth.length > 1" class="bg-card flex flex-col gap-3 rounded-2xl border p-4 lg:col-span-2">
          <h3 class="font-medium">{{ $t("Сумма заказов по месяцам, ₴") }}</h3>
          <BarChart :labels="data.byMonth.map((m) => monthLabel(m.month))" :values="data.byMonth.map((m) => m.revenue)" :format="uah" />
        </section>
        <section class="bg-card flex flex-col gap-3 rounded-2xl border p-4">
          <h3 class="font-medium">{{ $t("Сумма заказов по магазинам, ₴") }}</h3>
          <BarChart horizontal :labels="data.byStore.map((s) => $td(s.name))" :values="data.byStore.map((s) => s.revenue)" :format="uah" />
        </section>
        <section class="bg-card flex flex-col gap-3 rounded-2xl border p-4">
          <h3 class="font-medium">{{ $t("Заказы по источникам") }}</h3>
          <BarChart horizontal :labels="data.bySource.map((s) => $td(s.name))" :values="data.bySource.map((s) => s.orders)" :format="count" />
          <ul class="text-muted-foreground flex flex-col gap-1 text-xs">
            <li v-for="s in data.bySource" :key="s.name" class="flex justify-between gap-2">
              <span>{{ $td(s.name) }}</span><span class="tabular-nums">{{ s.orders }} · {{ uah(s.revenue) }}</span>
            </li>
          </ul>
        </section>
        <section class="bg-card flex flex-col gap-3 rounded-2xl border p-4 lg:col-span-2">
          <h3 class="font-medium">{{ $t("Заказы по статусам") }}</h3>
          <BarChart horizontal :labels="data.byStatus.map((s) => $td(s.name))" :values="data.byStatus.map((s) => s.orders)" :format="count" />
          <ul class="text-muted-foreground flex flex-col gap-1 text-xs">
            <li v-for="s in data.byStatus" :key="s.name" class="flex justify-between gap-2">
              <span>{{ $td(s.name) }}</span><span class="tabular-nums">{{ s.orders }} · {{ uah(s.revenue) }}</span>
            </li>
          </ul>
          <p class="text-muted-foreground text-xs">{{ $t("Здесь все заказы периода, отменённые тоже. В сумму заказов и «Получено» отменённые не входят.") }}</p>
        </section>
      </div>
      <p v-else class="text-muted-foreground text-sm">{{ $t("Все заказы периода отменены.") }}</p>

      <h2 class="text-lg font-semibold">{{ $t("Просчёты") }}</h2>
      <div class="grid grid-cols-2 gap-3 xl:grid-cols-4" :class="loading && 'opacity-60'">
        <div v-for="t in calcTiles" :key="t.label" class="bg-card flex flex-col gap-1 rounded-2xl border p-4">
          <span class="text-muted-foreground text-xs">{{ t.label }}</span>
          <span class="text-2xl font-semibold tabular-nums">{{ t.value }}</span>
          <span v-if="t.hint" class="text-muted-foreground text-xs">{{ t.hint }}</span>
        </div>
      </div>
      <p v-if="!data.calculations.count" class="text-muted-foreground text-sm">{{ $t("За этот период просчётов нет.") }}</p>
      <div v-else class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section class="bg-card flex flex-col gap-3 rounded-2xl border p-4">
          <h3 class="font-medium">{{ $t("Сумма просчётов по магазинам, ₴") }}</h3>
          <BarChart horizontal :labels="data.calculations.byStore.map((s) => $td(s.name))" :values="data.calculations.byStore.map((s) => s.revenue)" :format="uah" />
        </section>
        <section class="bg-card flex flex-col gap-3 rounded-2xl border p-4">
          <h3 class="font-medium">{{ $t("Просчёты по источникам") }}</h3>
          <BarChart horizontal :labels="data.calculations.bySource.map((s) => $td(s.name))" :values="data.calculations.bySource.map((s) => s.orders)" :format="count" />
          <ul class="text-muted-foreground flex flex-col gap-1 text-xs">
            <li v-for="s in data.calculations.bySource" :key="s.name" class="flex justify-between gap-2">
              <span>{{ $td(s.name) }}</span><span class="tabular-nums">{{ s.orders }} · {{ uah(s.revenue) }}</span>
            </li>
          </ul>
        </section>
        <section v-if="data.calculations.byReason.length" class="bg-card flex flex-col gap-3 rounded-2xl border p-4 lg:col-span-2">
          <h3 class="font-medium">{{ $t("Почему не купили") }}</h3>
          <BarChart horizontal :labels="data.calculations.byReason.map((s) => $td(s.name))" :values="data.calculations.byReason.map((s) => s.orders)" :format="count" />
          <ul class="text-muted-foreground flex flex-col gap-1 text-xs">
            <li v-for="s in data.calculations.byReason" :key="s.name" class="flex justify-between gap-2">
              <span>{{ $td(s.name) }}</span><span class="tabular-nums">{{ s.orders }} · {{ uah(s.revenue) }}</span>
            </li>
          </ul>
        </section>
      </div>

      <SalesPlan />

      <section class="bg-card flex flex-col gap-3 rounded-2xl border p-4">
        <h3 class="font-medium">{{ $t("Менеджеры") }}</h3>
        <!-- На телефоне — карточки вместо широкой таблицы -->
        <ul class="flex flex-col gap-2 md:hidden">
          <li v-for="m in managers" :key="m.id ?? 'none'" class="bg-muted/40 flex flex-col gap-1.5 rounded-xl p-3 text-sm">
            <span class="font-medium">{{ $td(m.name) }}</span>
            <span class="text-muted-foreground flex justify-between gap-2"><span>{{ $t("Заказы") }}</span><span class="text-foreground tabular-nums">{{ m.orders }} · {{ uah(m.revenue) }}</span></span>
            <span class="text-muted-foreground flex justify-between gap-2"><span>{{ $t("Маржа") }}</span><span class="text-foreground tabular-nums">{{ uah(m.margin) }}</span></span>
            <span class="text-muted-foreground flex justify-between gap-2"><span>{{ $t("Просчёты") }}</span><span class="text-foreground tabular-nums">{{ m.calculations }} · {{ uah(m.calculationsSum) }} · {{ percent(m.converted, m.calculations) }}</span></span>
            <span class="text-muted-foreground flex justify-between gap-2"><span>{{ $t("ИИ-фото") }}</span><span class="text-foreground tabular-nums">{{ m.aiGenerations }} · {{ usd(m.aiCost) }}</span></span>
          </li>
          <li v-if="!managers.length" class="text-muted-foreground text-sm">{{ $t("За этот период пусто") }}</li>
        </ul>
        <Table class="hidden md:table">
          <TableHeader>
            <TableRow>
              <TableHead>{{ $t("Менеджер") }}</TableHead>
              <TableHead class="text-right">{{ $t("Заказов") }}</TableHead>
              <TableHead class="text-right">{{ $t("Сумма заказов") }}</TableHead>
              <TableHead class="text-right">{{ $t("Маржа") }}</TableHead>
              <TableHead class="text-right">{{ $t("Просчётов") }}</TableHead>
              <TableHead class="text-right">{{ $t("Сумма просчётов") }}</TableHead>
              <TableHead class="text-right">{{ $t("Просчёт → заказ") }}</TableHead>
              <TableHead class="text-right">{{ $t("ИИ-фото") }}</TableHead>
              <TableHead class="text-right">{{ $t("Расход ИИ") }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="m in managers" :key="m.id ?? 'none'">
              <TableCell class="font-medium">{{ $td(m.name) }}</TableCell>
              <TableCell class="text-right tabular-nums">{{ m.orders }}</TableCell>
              <TableCell class="text-right tabular-nums">{{ uah(m.revenue) }}</TableCell>
              <TableCell class="text-right tabular-nums">{{ uah(m.margin) }}</TableCell>
              <TableCell class="text-right tabular-nums">{{ m.calculations }}</TableCell>
              <TableCell class="text-right tabular-nums">{{ uah(m.calculationsSum) }}</TableCell>
              <TableCell class="text-right tabular-nums">{{ percent(m.converted, m.calculations) }}</TableCell>
              <TableCell class="text-right tabular-nums">{{ m.aiGenerations }}</TableCell>
              <TableCell class="text-right tabular-nums">{{ usd(m.aiCost) }}</TableCell>
            </TableRow>
            <TableRow v-if="!managers.length">
              <TableCell colspan="9" class="text-muted-foreground text-center">{{ $t("За этот период пусто") }}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <p class="text-muted-foreground text-xs">
          {{ $t("Продажа засчитывается автору просчёта, а заказ без просчёта — тому, кто его создал. Старые заказы, созданные до учёта менеджеров, — в строке «Не указан».") }}
        </p>
      </section>
    </template>
  </div>
</template>
