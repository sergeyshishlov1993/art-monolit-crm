<script setup lang="ts">
import { ref, watch } from "vue";
import axios from "axios";
import { toast } from "vue-sonner";
import { useDebounceFn } from "@vueuse/core";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import DialogHead from "@/components/base/DialogHead.vue";
import NothingFound from "@/components/base/NothingFound.vue";
import SearchInput from "@/components/base/SearchInput.vue";
import { CalendarDays } from "@/lib/icons";
import { ApiUrl } from "@/services/api";
import { formatDay } from "@/utils/orderDates";
import type { Order } from "@/types/api";
import { tr } from "@/i18n";

// Выбор заказа на день календаря. day — null окно закрыто. У заказа с датой выбор переносит установку.
export type Installation = Pick<Order, "id" | "order_number" | "name" | "first_name" | "second_name" | "phone" | "address" | "storeAddress" | "status" | "installDate" | "installTime">;
const props = defineProps<{ day: string | null }>();
const emit = defineEmits<{ close: []; saved: [] }>();

const LIMIT = 50; // столько отдаёт сервер
const date = ref("");
const time = ref(""); // обязательно: без него заказ не выбрать
const search = ref("");
const orders = ref<Installation[]>([]);
const loading = ref(false);
const saving = ref(false);

let latest = 0;
async function load() {
  const request = ++latest;
  loading.value = true;
  try {
    const { data } = await axios.get<Installation[]>(`${ApiUrl}/orders/installations/candidates`, { params: { search: search.value || undefined } });
    if (request === latest) orders.value = data;
  } catch {
    // текст ошибки показывает общий перехватчик axios
  } finally {
    if (request === latest) loading.value = false;
  }
}
const loadSoon = useDebounceFn(load, 300);
watch(search, () => props.day && loadSoon());
watch(
  () => props.day,
  (day) => {
    if (!day) return;
    date.value = day;
    time.value = "";
    search.value = "";
    orders.value = [];
    load();
  },
);

async function pick(o: Installation) {
  saving.value = true;
  try {
    await axios.put(`${ApiUrl}/orders/${o.id}/install-date`, { installDate: date.value, installTime: time.value });
    toast.success(tr("Заказ №{0}: установка {1} в {2}", [o.order_number.toUpperCase(), formatDay(date.value), time.value]));
    emit("saved");
    emit("close");
  } catch {
    // текст ошибки показывает общий перехватчик axios
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Dialog :open="day !== null" @update:open="(open) => !open && emit('close')">
    <DialogContent class="top-[10vh] translate-y-0 sm:max-w-lg">
      <DialogHead :icon="CalendarDays" :title="$t('Добавить установку')" :description="$t('Укажите время и выберите заказ')" />
      <div class="flex min-w-0 flex-col gap-3">
        <div class="flex gap-2">
          <Input v-model="date" type="date" :aria-label="$t('День установки')" class="dark:[color-scheme:dark]" />
          <Input v-model="time" type="time" :aria-label="$t('Время установки')" class="w-32 shrink-0 dark:[color-scheme:dark]" />
        </div>
        <p v-if="!time" class="text-muted-foreground text-sm">{{ $t("Сначала укажите время установки.") }}</p>
        <SearchInput v-model="search" :placeholder="$t('Номер, имя или телефон')" class="sm:w-full" />
        <div class="flex max-h-[45vh] flex-col gap-1.5 overflow-y-auto" :class="loading && 'opacity-60'">
          <template v-if="loading && !orders.length"><Skeleton v-for="i in 4" :key="i" class="h-14 shrink-0 rounded-xl" /></template>
          <button
            v-for="o in orders"
            :key="o.id"
            type="button"
            class="bg-secondary hover:bg-accent flex items-center justify-between gap-3 max-sm:flex-col max-sm:items-start max-sm:gap-0.5 rounded-xl px-3 py-2 text-left text-sm transition-colors disabled:opacity-50"
            :disabled="saving || !date || !time || (o.installDate === date && o.installTime === time)"
            @click="pick(o)"
          >
            <span class="max-w-full min-w-0">
              <span class="block truncate font-medium">№{{ o.order_number.toUpperCase() }} {{ o.first_name }} {{ o.second_name }}</span>
              <span class="text-muted-foreground block truncate">{{ o.address || o.name }}</span>
            </span>
            <span v-if="o.installDate" class="text-muted-foreground shrink-0 text-xs">{{ $t("сейчас") }} {{ formatDay(o.installDate) }} {{ o.installTime }}</span>
          </button>
          <NothingFound v-if="!orders.length && !loading && search" class="py-4 text-sm" @reset="(search = ''), load()" />
          <p v-else-if="!orders.length && !loading" class="text-muted-foreground py-4 text-center text-sm">{{ $t("Активных заказов нет") }}</p>
          <p v-if="orders.length === LIMIT" class="text-muted-foreground py-2 text-center text-xs">{{ $t("Показаны первые") }} {{ LIMIT }}: {{ $t("уточните поиск") }}</p>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>
