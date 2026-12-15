<script setup lang="ts">
import { computed, ref, watch } from "vue";
import axios from "axios";
import { toast } from "vue-sonner";
import { ChevronLeft, ChevronRight, Plus, X } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { ApiUrl } from "@/services/api";
import { kyivToday, monthDays, orderDates, shiftMonth } from "@/utils/orderDates";
import { usePermissionStore } from "@/stores/PermissionStore";
import PickOrderDialog from "./PickOrderDialog.vue";
import type { Installation } from "./PickOrderDialog.vue";
import { dateLocale, tr } from "@/i18n";

// Календарь установок: заказы по дню установки. Сотрудник с магазином видит только свой магазин (решает бэк).
// Ставить и убирать заказы может тот, у кого есть право «Может вносить заказы».
const canWrite = usePermissionStore().hasPermission("can_write_orders");
const picking = ref<string | null>(null); // день, на который выбирают заказ; null — окно закрыто
const today = kyivToday();
const month = ref(today.slice(0, 7));
const orders = ref<Installation[]>([]);
const loading = ref(false);
const days = computed(() => monthDays(month.value));
const title = computed(() => {
  const text = new Date(`${month.value}-01T00:00:00Z`).toLocaleDateString(dateLocale, { month: "long", year: "numeric", timeZone: "UTC" });
  return text[0].toUpperCase() + text.slice(1);
});
const byDay = computed(() => {
  const map = new Map<string, Installation[]>();
  for (const o of orders.value) map.set(o.installDate!, [...(map.get(o.installDate!) ?? []), o]);
  return map;
});
// На телефоне — список дней месяца, где есть установки
const busyDays = computed(() => days.value.filter((d) => d.startsWith(month.value) && byDay.value.has(d)));
const dayLabel = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString(dateLocale, { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" });
const WEEK = [tr("Пн"), tr("Вт"), tr("Ср"), tr("Чт"), tr("Пт"), tr("Сб"), tr("Вс")];

// Быстрое листание: ответ прошлого месяца не затирает новый
let latest = 0;
async function load() {
  const request = ++latest;
  loading.value = true;
  try {
    const { data } = await axios.get<Installation[]>(`${ApiUrl}/orders/installations`, { params: { from: days.value[0], to: days.value.at(-1) } });
    if (request === latest) orders.value = data;
  } catch {
    // текст ошибки показывает общий перехватчик axios
  } finally {
    if (request === latest) loading.value = false;
  }
}
watch(month, () => { orders.value = []; load(); }, { immediate: true });

async function removeFromDay(o: Installation) {
  try {
    await axios.put(`${ApiUrl}/orders/${o.id}/install-date`, { installDate: null });
    toast.success(tr("Заказ №{0} убран с календаря", [o.order_number.toUpperCase()]));
    load();
  } catch {
    // текст ошибки показывает общий перехватчик axios
  }
}
const canRemove = (o: Installation) => canWrite && o.status !== "completed";

const isOverdue = (o: Installation) => orderDates(o, today).some((d) => d.overdue);
const client = (o: Installation) => [o.first_name, o.second_name].filter(Boolean).join(" ");
const cardClass = (o: Installation) =>
  o.status === "completed" ? "bg-success/10 text-muted-foreground" : isOverdue(o) ? "bg-destructive/15 text-destructive" : "bg-secondary hover:bg-accent";
const stateLabel = (o: Installation) => (o.status === "completed" ? tr("Завершён") : isOverdue(o) ? tr("Просрочено") : "");
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div class="flex items-center gap-2">
        <Button variant="outline" size="icon" :aria-label="$t('Предыдущий месяц')" @click="month = shiftMonth(month, -1)"><ChevronLeft /></Button>
        <h2 class="min-w-40 text-center text-lg font-semibold" aria-live="polite">{{ title }}</h2>
        <Button variant="outline" size="icon" :aria-label="$t('Следующий месяц')" @click="month = shiftMonth(month, 1)"><ChevronRight /></Button>
      </div>
      <div class="flex gap-2">
        <Button variant="outline" :disabled="month === today.slice(0, 7)" @click="month = today.slice(0, 7)">{{ $t("Сегодня") }}</Button>
        <Button v-if="canWrite" @click="picking = today"><Plus />{{ $t("Добавить установку") }}</Button>
      </div>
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
          :class="[!day.startsWith(month) && 'opacity-45', day === today && 'border-primary', canWrite && 'hover:bg-accent/40 group cursor-pointer transition-colors']"
          @click="canWrite && (picking = day)"
        >
          <!-- С клавиатуры день открывает кнопка с числом; клик по ней всплывает до ячейки -->
          <component
            :is="canWrite ? 'button' : 'span'"
            :type="canWrite ? 'button' : undefined"
            :aria-label="canWrite ? $t('Добавить установку: {0}', [dayLabel(day)]) : undefined"
            class="flex items-center justify-between rounded-md px-1 text-left text-sm tabular-nums"
            :class="day === today ? 'font-semibold' : 'text-muted-foreground'"
          >
            {{ Number(day.slice(8)) }}<Plus v-if="canWrite" class="size-4 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100" />
          </component>
          <div v-for="o in byDay.get(day)" :key="o.id" class="flex items-start rounded-lg text-xs leading-snug transition-colors" :class="cardClass(o)" @click.stop>
            <router-link
              :to="{ name: 'readOrder', query: { id: o.id } }"
              class="min-w-0 flex-1 px-2 py-1"
              :title="[o.installTime, client(o), o.phone, o.address, stateLabel(o)].filter(Boolean).join('\n')"
            >
              <span class="block truncate font-medium">{{ o.installTime }} №{{ o.order_number.toUpperCase() }} {{ client(o) }}</span>
              <span class="block truncate">{{ stateLabel(o) || o.address }}</span>
            </router-link>
            <button v-if="canRemove(o)" type="button" class="p-1 opacity-60 hover:opacity-100" :aria-label="$t('Убрать заказ №{0} с календаря', [o.order_number.toUpperCase()])" :title="$t('Убрать с календаря')" @click="removeFromDay(o)">
              <X class="size-4" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="flex flex-col gap-4 md:hidden">
      <section v-for="day in busyDays" :key="day" class="flex flex-col gap-2">
        <h3 class="text-sm font-medium" :class="day !== today && 'text-muted-foreground'">{{ dayLabel(day) }}<template v-if="day === today"> · {{ $t("сегодня") }}</template></h3>
        <div v-for="o in byDay.get(day)" :key="o.id" class="flex items-start rounded-xl text-sm" :class="cardClass(o)">
          <router-link :to="{ name: 'readOrder', query: { id: o.id } }" class="flex min-w-0 flex-1 flex-col gap-0.5 p-3">
            <span class="font-medium">{{ o.installTime }} №{{ o.order_number.toUpperCase() }} {{ client(o) }}</span>
            <span>{{ o.address }}</span>
            <span>{{ o.phone }}</span>
            <span v-if="stateLabel(o)" class="font-medium">{{ stateLabel(o) }}</span>
          </router-link>
          <button v-if="canRemove(o)" type="button" class="p-3" :aria-label="$t('Убрать заказ №{0} с календаря', [o.order_number.toUpperCase()])" @click="removeFromDay(o)">
            <X class="size-5" />
          </button>
        </div>
      </section>
      <p v-if="!busyDays.length && !loading" class="text-muted-foreground text-sm">{{ $t("В этом месяце установок нет") }}</p>
    </div>

    <PickOrderDialog v-if="canWrite" :day="picking" @close="picking = null" @saved="load" />
  </div>
</template>
