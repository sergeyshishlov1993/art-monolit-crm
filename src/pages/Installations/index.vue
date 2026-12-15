<script setup lang="ts">
import { computed, ref, watch } from "vue";
import axios from "axios";
import { ChevronLeft, ChevronRight } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { ApiUrl } from "@/services/api";
import { kyivToday, monthDays, orderDates, shiftMonth } from "@/utils/orderDates";
import type { Order } from "@/types/api";

// Календарь установок: заказы по дню установки. Сотрудник с магазином видит только свой магазин (решает бэк).
type Installation = Pick<Order, "id" | "order_number" | "name" | "first_name" | "second_name" | "phone" | "address" | "storeAddress" | "status" | "installDate">;

const today = kyivToday();
const month = ref(today.slice(0, 7));
const orders = ref<Installation[]>([]);
const loading = ref(false);
const days = computed(() => monthDays(month.value));
const title = computed(() => {
  const text = new Date(`${month.value}-01T00:00:00Z`).toLocaleDateString("ru-RU", { month: "long", year: "numeric", timeZone: "UTC" });
  return text[0].toUpperCase() + text.slice(1);
});
const byDay = computed(() => {
  const map = new Map<string, Installation[]>();
  for (const o of orders.value) map.set(o.installDate!, [...(map.get(o.installDate!) ?? []), o]);
  return map;
});
// На телефоне — список дней месяца, где есть установки
const busyDays = computed(() => days.value.filter((d) => d.startsWith(month.value) && byDay.value.has(d)));
const dayLabel = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("ru-RU", { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" });
const WEEK = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

// Быстрое листание: ответ прошлого месяца не затирает новый
let latest = 0;
watch(
  month,
  async () => {
    const request = ++latest;
    loading.value = true;
    orders.value = [];
    try {
      const { data } = await axios.get<Installation[]>(`${ApiUrl}/orders/installations`, { params: { from: days.value[0], to: days.value.at(-1) } });
      if (request === latest) orders.value = data;
    } catch {
      // текст ошибки показывает общий перехватчик axios
    } finally {
      if (request === latest) loading.value = false;
    }
  },
  { immediate: true },
);

const isOverdue = (o: Installation) => orderDates(o, today).some((d) => d.overdue);
const client = (o: Installation) => [o.first_name, o.second_name].filter(Boolean).join(" ");
const cardClass = (o: Installation) =>
  o.status === "completed" ? "bg-success/10 text-muted-foreground" : isOverdue(o) ? "bg-destructive/15 text-destructive" : "bg-secondary hover:bg-accent";
const stateLabel = (o: Installation) => (o.status === "completed" ? "Завершён" : isOverdue(o) ? "Просрочено" : "");
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div class="flex items-center gap-2">
        <Button variant="outline" size="icon" aria-label="Предыдущий месяц" @click="month = shiftMonth(month, -1)"><ChevronLeft /></Button>
        <h2 class="min-w-40 text-center text-lg font-semibold" aria-live="polite">{{ title }}</h2>
        <Button variant="outline" size="icon" aria-label="Следующий месяц" @click="month = shiftMonth(month, 1)"><ChevronRight /></Button>
      </div>
      <Button variant="outline" :disabled="month === today.slice(0, 7)" @click="month = today.slice(0, 7)">Сегодня</Button>
    </div>

    <div class="hidden md:block" :class="loading && 'opacity-60'">
      <div class="text-muted-foreground grid grid-cols-7 gap-1.5 pb-2 text-center text-sm">
        <span v-for="d in WEEK" :key="d">{{ d }}</span>
      </div>
      <div class="grid grid-cols-7 gap-1.5">
        <div
          v-for="day in days"
          :key="day"
          class="bg-card flex min-h-28 min-w-0 flex-col gap-1 rounded-xl border p-1.5"
          :class="[!day.startsWith(month) && 'opacity-45', day === today && 'border-primary']"
        >
          <span class="px-1 text-sm tabular-nums" :class="day === today ? 'font-semibold' : 'text-muted-foreground'">{{ Number(day.slice(8)) }}</span>
          <router-link
            v-for="o in byDay.get(day)"
            :key="o.id"
            :to="{ name: 'readOrder', query: { id: o.id } }"
            class="rounded-lg px-2 py-1 text-xs leading-snug transition-colors"
            :class="cardClass(o)"
            :title="[client(o), o.phone, o.address, stateLabel(o)].filter(Boolean).join('\n')"
          >
            <span class="block truncate font-medium">№{{ o.order_number.toUpperCase() }} {{ client(o) }}</span>
            <span class="block truncate">{{ stateLabel(o) || o.address }}</span>
          </router-link>
        </div>
      </div>
    </div>

    <div class="flex flex-col gap-4 md:hidden">
      <section v-for="day in busyDays" :key="day" class="flex flex-col gap-2">
        <h3 class="text-sm font-medium" :class="day !== today && 'text-muted-foreground'">{{ dayLabel(day) }}<template v-if="day === today"> · сегодня</template></h3>
        <router-link
          v-for="o in byDay.get(day)"
          :key="o.id"
          :to="{ name: 'readOrder', query: { id: o.id } }"
          class="flex flex-col gap-0.5 rounded-xl p-3 text-sm"
          :class="cardClass(o)"
        >
          <span class="font-medium">№{{ o.order_number.toUpperCase() }} {{ client(o) }}</span>
          <span>{{ o.address }}</span>
          <span>{{ o.phone }}</span>
          <span v-if="stateLabel(o)" class="font-medium">{{ stateLabel(o) }}</span>
        </router-link>
      </section>
      <p v-if="!busyDays.length && !loading" class="text-muted-foreground text-sm">В этом месяце установок нет</p>
    </div>
  </div>
</template>
