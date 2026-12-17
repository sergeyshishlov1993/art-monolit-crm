<script setup lang="ts">
import { ref, watch } from "vue";
import { toast } from "vue-sonner";
import { Input } from "@/components/ui/input";
import { fetchPlan, savePlan } from "@/services/ownerPanel";
import type { PlanRow, SalesPlan } from "@/services/ownerPanel";
import { formatMoney } from "@/utils/money";
import { tr } from "@/i18n";

// План продаж на месяц менеджерам и магазинам: сумма плана правится прямо здесь, факт — сумма заказов месяца.
const now = new Date();
const month = ref(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
const data = ref<SalesPlan | null>(null);

const load = async () => {
  if (/^\d{4}-\d{2}$/.test(month.value)) data.value = await fetchPlan(month.value).catch(() => null);
};
watch(month, load, { immediate: true });

const uah = (v: number) => `${formatMoney(Math.round(v))} ₴`;
const pct = (r: PlanRow) => (r.plan ? Math.round((r.fact / r.plan) * 100) : 0);

async function save(kind: "manager" | "store", row: PlanRow, value: string) {
  const amount = Number(value.replace(/\s/g, "").replace(",", ".")) || 0;
  if (amount === row.plan) return;
  try {
    await savePlan({ month: month.value, kind, key: row.key, amount });
    row.plan = amount;
    toast.success(amount ? tr("План сохранён") : tr("План убран"));
  } catch {
    // текст ошибки показывает общий перехватчик axios
  }
}
</script>

<template>
  <section class="bg-card flex flex-col gap-4 rounded-2xl border p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h3 class="font-medium">{{ $t("План продаж на месяц") }}</h3>
      <Input v-model="month" type="month" class="w-44 dark:[color-scheme:dark]" :aria-label="$t('Месяц плана')" />
    </div>
    <p v-if="!data" class="text-muted-foreground text-sm">{{ $t("Загружаем…") }}</p>
    <div v-else class="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div v-for="group in ([['manager', 'Менеджеры', data.managers], ['store', 'Магазины', data.stores]] as const)" :key="group[0]" class="flex flex-col gap-3">
        <h4 class="text-muted-foreground text-sm">{{ $td(group[1]) }}</h4>
        <p v-if="!group[2].length" class="text-muted-foreground text-sm">{{ $t("Нет") }}</p>
        <div v-for="r in group[2]" :key="r.key" class="flex flex-col gap-1.5">
          <div class="flex items-center gap-2 text-sm">
            <span class="min-w-0 flex-1 truncate">{{ $td(r.name) }}</span>
            <Input
              :model-value="r.plan ? String(r.plan) : ''"
              inputmode="decimal"
              :placeholder="$t('План, ₴')"
              class="h-8 w-28 text-right"
              :aria-label="$t('План: {0}', [r.name])"
              @change="(e: Event) => save(group[0], r, (e.target as HTMLInputElement).value)"
            />
          </div>
          <div class="bg-muted h-2 overflow-hidden rounded-full" role="progressbar" :aria-valuenow="pct(r)" aria-valuemin="0" aria-valuemax="100" :aria-label="$t('Выполнение: {0}', [r.name])">
            <div class="h-full rounded-full" :class="pct(r) >= 100 ? 'bg-success' : 'bg-primary'" :style="{ width: `${Math.min(100, pct(r))}%` }" />
          </div>
          <span class="text-muted-foreground text-xs tabular-nums">
            {{ uah(r.fact) }}<template v-if="r.plan">{{ ` ${$t("из")} ${uah(r.plan)}` }} · {{ pct(r) }}%</template>
          </span>
        </div>
      </div>
    </div>
  </section>
</template>
