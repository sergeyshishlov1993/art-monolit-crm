<script setup lang="ts">
import { computed, ref } from "vue";
import { toast } from "vue-sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle, Loader2, Trash2 } from "@/lib/icons";
import { useOrders } from "@/stores/Orders";
import { confirmDelete } from "@/services/confirm";
import type { OrderPayment, PaymentMethod, PaymentState } from "@/types/api";
import { dateLocale, tr } from "@/i18n";

// Оплаты заказа: список, добавить, удалить. Сохраняются сразу (отдельно от «Сохранить»);
// «Оплачен полностью» сервер ставит сам, когда оплаты покрыли сумму заказа.
const props = defineProps<{
  orderId: string;
  payments: OrderPayment[];
  left: number; // остаток к оплате
  paidAt?: string | null;
  readonly?: boolean;
}>();
const emit = defineEmits<{ change: [state: PaymentState] }>();

const store = useOrders();
const METHODS: Record<PaymentMethod, string> = { cash: tr("Наличные"), card: tr("Карта"), invoice: tr("Счёт") };
const today = () => new Date().toLocaleDateString("sv-SE");
const amount = ref("");
const method = ref<PaymentMethod>("cash");
const date = ref(today());
const busy = ref(false);

const money = (v: string | number) => Number(v).toLocaleString(dateLocale, { maximumFractionDigits: 2 });
const day = (v: string) => new Date(v).toLocaleDateString(dateLocale);
const canAdd = computed(() => !props.readonly && props.left > 0);

async function run(action: () => Promise<PaymentState>, done: string) {
  busy.value = true;
  try {
    emit("change", await action());
    toast.success(done);
    return true;
  } catch {
    return false; // текст ошибки показывает общий перехватчик axios
  } finally {
    busy.value = false;
  }
}

async function add() {
  const value = Number(amount.value.replace(/\s/g, "").replace(",", "."));
  if (!(value > 0)) return toast.error(tr("Введите сумму оплаты"));
  const ok = await run(() => store.addPayment(props.orderId, { amount: value, method: method.value, paidAt: date.value }), tr("Оплата добавлена"));
  if (ok) {
    amount.value = "";
    date.value = today();
  }
}

const remove = (p: OrderPayment) =>
  confirmDelete(tr("Удалить оплату {0} ₴ от {1}?", [money(p.amount), day(p.paidAt)]), () => run(() => store.deletePayment(props.orderId, p.id), tr("Оплата удалена")));
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex items-center justify-between gap-2">
      <span class="text-muted-foreground">{{ $t("Оплаты") }}</span>
      <span v-if="paidAt" class="text-success flex items-center gap-1 text-xs font-medium">
        <CheckCircle class="size-4" />{{ $t("Оплачен полностью") }} {{ day(paidAt) }}
      </span>
    </div>

    <ul v-if="payments.length" class="flex flex-col gap-1">
      <li v-for="p in payments" :key="p.id" class="bg-background/60 flex items-center gap-2 rounded-lg px-3 py-1.5">
        <span class="tabular-nums">{{ day(p.paidAt) }}</span>
        <span class="text-muted-foreground truncate text-xs">{{ p.method ? METHODS[p.method] : $t("предоплата") }}</span>
        <span class="ml-auto font-medium tabular-nums">{{ money(p.amount) }} ₴</span>
        <button
          v-if="!readonly"
          type="button"
          class="text-muted-foreground hover:text-destructive -mr-1 grid place-items-center p-1 pointer-coarse:size-11"
          :aria-label="$t('Удалить оплату {0} ₴', [money(p.amount)])"
          :disabled="busy"
          @click="remove(p)"
        >
          <Trash2 class="size-4" />
        </button>
      </li>
    </ul>
    <p v-else class="text-muted-foreground text-xs">{{ $t("Оплат пока нет") }}</p>

    <form v-if="canAdd" class="grid grid-cols-2 gap-2" @submit.prevent="add">
      <Input v-model="amount" inputmode="decimal" :placeholder="$t('Сумма, остаток {0}', [money(left)])" :aria-label="$t('Сумма оплаты')" class="col-span-2" />
      <Select v-model="method">
        <SelectTrigger class="w-full" :aria-label="$t('Способ оплаты')"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem v-for="(label, key) in METHODS" :key="key" :value="key">{{ label }}</SelectItem>
        </SelectContent>
      </Select>
      <Input v-model="date" type="date" :max="today()" :aria-label="$t('Дата оплаты')" class="px-2 dark:[color-scheme:dark]" />
      <div class="col-span-2 flex flex-wrap gap-2">
        <Button type="button" variant="outline" class="flex-1" :disabled="busy" @click="amount = String(left)">{{ $t("Весь остаток") }}</Button>
        <Button type="submit" class="flex-1" :disabled="busy"><Loader2 v-if="busy" class="animate-spin" />{{ $t("Добавить оплату") }}</Button>
      </div>
    </form>
  </div>
</template>
