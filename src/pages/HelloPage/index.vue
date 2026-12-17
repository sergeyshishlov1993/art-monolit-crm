<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import type { Component } from "vue";
import { useRouter } from "vue-router";
import IconLogo from "@/assets/icons/IconLogo.vue";
import IconButton from "@/components/base/IconButton.vue";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import CallbackDialog from "@/pages/TablePreOrdersCalculation/components/CallbackDialog.vue";
import { CalendarDays, Clock, Hourglass, LayoutGrid, Package, PhoneCalling, Plus, TriangleAlert, Truck, Wallet } from "@/lib/icons";
import { fetchHome, HOME_PERMISSIONS } from "@/services/home";
import type { HomeData, HomeStone } from "@/services/home";
import { usePermissionStore } from "@/stores/PermissionStore";
import type { PreOrder } from "@/types/api";
import { formatUAH } from "@/utils/money";
import { formatDay } from "@/utils/orderDates";
import { dateLocale, tr, trData } from "@/i18n";
import HomeBlock from "./HomeBlock.vue";
import type { HomeRow } from "./HomeBlock.vue";

// Главная: сводка по правам сотрудника. Какие блоки прислать, решает бэк.
const { hasPermission } = usePermissionStore();
const router = useRouter();
const hasHome = HOME_PERMISSIONS.some(hasPermission);
const data = ref<HomeData | null>(null);
const loading = ref(hasHome);
const calling = ref<PreOrder | null>(null);

async function load() {
  try {
    data.value = await fetchHome();
  } catch (error) {
    console.error("Ошибка загрузки главной:", error); // текст ошибки показывает общий перехватчик axios
  } finally {
    loading.value = false;
  }
}
onMounted(() => hasHome && load());

const join = (parts: (string | null | undefined)[], by = " · ") => parts.filter(Boolean).join(by);
const person = (o: { first_name?: string | null; second_name?: string | null }) => join([o.first_name, o.second_name], " ");
const orderRow = (o: { id: string; order_number: string; name: string | null; first_name?: string | null; second_name?: string | null }) => ({
  id: o.id,
  title: join([`№${o.order_number.toUpperCase()}`, o.name], " "),
  // без права вносить заказы роутер сам откроет просмотр
  to: hasPermission("orders") ? { name: "orders-create", query: { id: o.id, isCreated: "false" } } : undefined,
});
const stoneRow = (section: string) => (s: HomeStone): HomeRow => ({
  id: s.id,
  title: s.name || "—",
  text: join([s.length, s.width, s.thickness], "×"),
  note: `${s.quantity ?? 0} ${tr("шт")}`,
  to: section,
});

type Block = { key: string; title: string; icon: Component; to: string; rows: HomeRow[] };
const blocks = computed(() => {
  const d = data.value;
  if (!d) return [];
  const list: (Block | undefined)[] = [
    d.callbacks && {
      key: "callbacks", title: tr("Пора перезвонить"), icon: PhoneCalling, to: "/calculate",
      rows: d.callbacks.map((p) => ({
        id: p.id, title: person(p) || p.phone || "—", text: join([p.number ? `№${p.number}` : "", p.name, p.phone]), warn: true,
        note: new Date(p.callbackAt!).toLocaleString(dateLocale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }),
        to: { name: "calculate-create", query: { id: p.id, isCreated: "false" } },
      })),
    },
    d.overdue && {
      key: "overdue", title: tr("Готовность просрочена"), icon: Clock, to: "/orders",
      rows: d.overdue.map((o) => ({ ...orderRow(o), text: person(o), note: formatDay(o.readyDate), warn: true })),
    },
    d.stuck && {
      key: "stuck", title: tr("Застряли дольше {0} дн.", [d.stuckDays]), icon: Hourglass, to: "/orders",
      rows: d.stuck.map((o) => ({ ...orderRow(o), text: trData(o.status), note: `${o.days} ${tr("дн.")}` })),
    },
    d.installations && {
      key: "installations", title: tr("Установки на неделю"), icon: CalendarDays, to: "/installations",
      rows: d.installations.map((o) => ({ ...orderRow(o), text: join([person(o), o.address]), note: join([formatDay(o.installDate).slice(0, 5), o.installTime], " ") })),
    },
    d.shortage && {
      key: "shortage", title: tr("Заказам не хватает камня"), icon: LayoutGrid, to: "/materials",
      rows: d.shortage.map((o) => ({ ...orderRow(o), to: orderRow(o).to ?? "/materials", text: o.missing.map((m) => `${m.name ?? "—"}: ${m.deficit} ${tr("шт")}`).join(", ") })),
    },
    d.lowStock && { key: "lowStock", title: tr("Камень заканчивается"), icon: Package, to: "/warehouse", rows: d.lowStock.map(stoneRow("/warehouse")) },
    d.arrival && { key: "arrival", title: tr("Ждёт переноса на склад"), icon: Truck, to: "/arrival", rows: d.arrival.map(stoneRow("/arrival")) },
    d.defective && { key: "defective", title: tr("Несписанный брак"), icon: TriangleAlert, to: "/defective", rows: d.defective.map(stoneRow("/defective")) },
  ];
  return list.filter((b): b is Block => !!b);
});
const callback = (id: string) => (calling.value = (data.value?.callbacks?.find((p) => p.id === id) as PreOrder | undefined) ?? null);
</script>

<template>
  <div v-if="!hasHome" class="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
    <span class="grid size-24 place-items-center rounded-3xl bg-black ring-1 ring-white/10">
      <IconLogo class="size-16" />
    </span>
    <h2 class="text-3xl font-bold tracking-tight">{{ $t("Добро пожаловать") }}</h2>
    <p class="text-muted-foreground max-w-md">{{ $t("Добро пожаловать в нашу систему! Начните работу, используя меню слева.") }}</p>
  </div>

  <div v-else class="page">
    <div v-if="data?.debt || hasPermission('can_write_orders') || hasPermission('calculation')" class="page-header">
      <p v-if="data?.debt" class="flex flex-wrap items-center gap-x-2 text-sm">
        <Wallet class="text-muted-foreground size-5" />{{ $t("Клиенты должны доплатить") }}
        <b class="text-lg whitespace-nowrap tabular-nums">{{ formatUAH(data.debt.sum) }}</b>
        <span class="text-muted-foreground">{{ $t("заказов: {0}", [data.debt.orders]) }}</span>
      </p>
      <div class="btn-row ml-auto flex flex-wrap gap-2">
        <Button v-if="hasPermission('calculation')" variant="outline" @click="router.push({ name: 'calculate-create' })"><Plus />{{ $t("Новый просчёт") }}</Button>
        <Button v-if="hasPermission('can_write_orders')" @click="router.push({ name: 'orders-create' })"><Plus />{{ $t("Новый заказ") }}</Button>
      </div>
    </div>

    <div v-if="loading" class="grid grid-cols-1 gap-4 lg:grid-cols-2" :aria-label="$t('Загрузка')">
      <Skeleton v-for="i in 4" :key="i" class="h-40 rounded-2xl" />
    </div>
    <div v-else class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <HomeBlock v-for="b in blocks" :key="b.key" :title="b.title" :icon="b.icon" :to="b.to" :rows="b.rows">
        <template v-if="b.key === 'callbacks'" #action="{ id }">
          <IconButton :icon="PhoneCalling" :label="$t('Перенести или убрать перезвон')" @click="callback(id)" />
        </template>
      </HomeBlock>
    </div>

    <CallbackDialog :row="calling" @close="calling = null" @saved="load" />
  </div>
</template>
