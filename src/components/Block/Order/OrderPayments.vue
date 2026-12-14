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
const METHODS: Record<PaymentMethod, string> = { cash: "Наличные", card: "Карта", invoice: "Счёт" };
const today = () => new Date().toLocaleDateString("sv-SE");
const amount = ref("");
const method = ref<PaymentMethod>("cash");
const date = ref(today());
const busy = ref(false);

const money = (v: string | number) => Number(v).toLocaleString("ru", { maximumFractionDigits: 2 });
const day = (v: string) => new Date(v).toLocaleDateString("ru");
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
  if (!(value > 0)) return toast.error("Введите сумму оплаты");
  const ok = await run(() => store.addPayment(props.orderId, { amount: value, method: method.value, paidAt: date.value }), "Оплата добавлена");
  if (ok) {
    amount.value = "";
    date.value = today();
  }
}

const remove = (p: OrderPayment) =>
  confirmDelete(`Удалить оплату ${money(p.amount)} ₴ от ${day(p.paidAt)}?`, () => run(() => store.deletePayment(props.orderId, p.id), "Оплата удалена"));
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex items-center justify-between gap-2">
      <span class="text-muted-foreground">Оплаты</span>
      <span v-if="paidAt" class="text-success flex items-center gap-1 text-xs font-medium">
        <CheckCircle class="size-4" />Оплачен полностью {{ day(paidAt) }}
      </span>
    </div>

    <ul v-if="payments.length" class="flex flex-col gap-1">
      <li v-for="p in payments" :key="p.id" class="bg-background/60 flex items-center gap-2 rounded-lg px-3 py-1.5">
        <span class="tabular-nums">{{ day(p.paidAt) }}</span>
        <span class="text-muted-foreground truncate text-xs">{{ p.method ? METHODS[p.method] : "предоплата" }}</span>
        <span class="ml-auto font-medium tabular-nums">{{ money(p.amount) }} ₴</span>
        <button
          v-if="!readonly"
          type="button"
          class="text-muted-foreground hover:text-destructive -mr-1 p-1"
          :aria-label="`Удалить оплату ${money(p.amount)} ₴`"
          :disabled="busy"
          @click="remove(p)"
        >
          <Trash2 class="size-4" />
        </button>
      </li>
    </ul>
    <p v-else class="text-muted-foreground text-xs">Оплат пока нет</p>

    <form v-if="canAdd" class="grid grid-cols-2 gap-2" @submit.prevent="add">
      <Input v-model="amount" inputmode="decimal" :placeholder="`Сумма, остаток ${money(left)}`" aria-label="Сумма оплаты" class="col-span-2" />
      <Select v-model="method">
        <SelectTrigger class="w-full" aria-label="Способ оплаты"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem v-for="(label, key) in METHODS" :key="key" :value="key">{{ label }}</SelectItem>
        </SelectContent>
      </Select>
      <Input v-model="date" type="date" :max="today()" aria-label="Дата оплаты" class="dark:[color-scheme:dark]" />
      <div class="col-span-2 flex gap-2">
        <Button type="button" variant="outline" class="flex-1" :disabled="busy" @click="amount = String(left)">Весь остаток</Button>
        <Button type="submit" class="flex-1" :disabled="busy"><Loader2 v-if="busy" class="animate-spin" />Добавить оплату</Button>
      </div>
    </form>
  </div>
</template>
