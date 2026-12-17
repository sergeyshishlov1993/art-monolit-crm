<script setup lang="ts">
import { computed, ref } from "vue";
import axios from "axios";
import { toast } from "vue-sonner";
import logoUrl from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import DialogHead from "@/components/base/DialogHead.vue";
import { Document, FileDown, Loader2 } from "@/lib/icons";
import { ApiUrl } from "@/services/api";
import type { Company } from "@/services/ownerPanel";
import { useOrders } from "@/stores/Orders";
import { formatUAH, toMoney } from "@/utils/money";
import { documentDefinition, documentTotal, orderDocument } from "@/utils/orderDocuments";
import type { DocumentKind, OrderDocument } from "@/utils/orderDocuments";
import { kyivToday } from "@/utils/orderDates";
import { downloadPdf } from "@/utils/pdf";
import { tr } from "@/i18n";

// «Счёт» и «Акт» по сохранённому заказу. Текст правится перед печатью, суммы — только из заказа.
defineOptions({ inheritAttrs: false });
const props = defineProps<{ orderId: string; kind: DocumentKind }>();
const store = useOrders();
const label = props.kind === "invoice" ? tr("Счёт") : tr("Акт");

const open = ref(false);
const loading = ref(false);
const printing = ref(false);
const doc = ref<OrderDocument | null>(null);
const orderTotal = ref(0);

const COMPANY_FIELDS: { key: keyof Company; label: string }[] = [
  { key: "name", label: tr("Название ФОП или ТОВ") },
  { key: "code", label: tr("Код ЕГРПОУ или РНОКПП") },
  { key: "tax", label: tr("Налоги") },
  { key: "iban", label: "IBAN" },
  { key: "bank", label: tr("Банк") },
];
const missing = computed(() => COMPANY_FIELDS.filter((f) => !doc.value?.company[f.key].trim()).map((f) => f.label));

async function show() {
  loading.value = true;
  try {
    const [order, { data: company }] = await Promise.all([store.fetchListRow(props.orderId), axios.get<Company>(`${ApiUrl}/orders/company`)]);
    doc.value = orderDocument(props.kind, order, company, kyivToday());
    orderTotal.value = toMoney(order.totalPrice);
    open.value = true;
  } catch (error) {
    console.error("Ошибка загрузки заказа для документа:", error); // текст ошибки API показывает общий перехватчик axios
  } finally {
    loading.value = false;
  }
}

// pdfmake берёт картинку только строкой data:
async function logoDataUrl() {
  const blob = await (await fetch(logoUrl)).blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function print() {
  printing.value = true;
  try {
    await downloadPdf(documentDefinition(doc.value!, await logoDataUrl()), `${props.kind === "invoice" ? "Рахунок" : "Акт"} ${doc.value!.number}.pdf`);
  } catch (error) {
    console.error("Ошибка печати документа:", error);
    toast.error(tr("Не удалось собрать файл"));
  } finally {
    printing.value = false;
  }
}
</script>

<template>
  <Button v-bind="$attrs" variant="outline" :disabled="loading" @click="show"><Loader2 v-if="loading" class="animate-spin" /><Document v-else />{{ label }}</Button>

  <Dialog v-model:open="open">
    <DialogContent v-if="doc" class="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
      <DialogHead :icon="Document" :title="`${label} №${doc.number}`" :description="$t('Данные сохранённого заказа. Правки здесь меняют только документ, суммы берутся из заказа.')" />
      <p v-if="missing.length" class="text-warning text-sm">
        {{ $t("Не заполнено: {0}. В документе будет линия. Постоянные реквизиты владелец вносит в «Настройках».", [missing.join(", ")]) }}
      </p>
      <p v-if="doc.total !== orderTotal" class="text-destructive text-sm">
        {{ $t("Сумма позиций {0} не сходится с суммой заказа {1}. Откройте заказ, проверьте и сохраните его.", [formatUAH(doc.total), formatUAH(orderTotal)]) }}
      </p>

      <div class="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        <label class="flex flex-col gap-1.5">{{ $t("Номер") }}<Input v-model="doc.number" /></label>
        <label class="flex flex-col gap-1.5">{{ $t("Дата") }}<Input v-model="doc.date" type="date" required class="dark:[color-scheme:dark]" /></label>
        <label v-for="f in COMPANY_FIELDS" :key="f.key" class="flex flex-col gap-1.5" :class="f.key === 'name' && 'sm:col-span-2'">{{ f.label }}<Input v-model="doc.company[f.key]" /></label>
        <label class="flex flex-col gap-1.5 sm:col-span-2">{{ $t("Заказчик") }}<Textarea v-model="doc.client" rows="3" /></label>
      </div>

      <fieldset class="flex flex-col gap-2 text-sm">
        <legend class="mb-2">{{ $t("Позиции") }}</legend>
        <template v-for="g in doc.groups" :key="g.title">
          <div v-for="(r, i) in g.rows" :key="i" class="flex items-center gap-3">
            <Input v-model="r.name" :aria-label="$t('Название')" />
            <span class="w-32 shrink-0 text-right tabular-nums">{{ formatUAH(r.sum) }}</span>
          </div>
        </template>
      </fieldset>

      <label class="flex flex-col gap-1.5 text-sm">
        {{ kind === "invoice" ? $t("Назначение платежа") : $t("Замечания заказчика") }}
        <Textarea v-model="doc.note" rows="2" />
      </label>
      <DialogFooter class="items-center gap-3">
        <span class="mr-auto text-sm">
          {{ kind === "invoice" ? $t("К оплате") : $t("Стоимость") }}: <b class="tabular-nums">{{ formatUAH(documentTotal(doc)) }}</b>
        </span>
        <Button :disabled="printing || !doc.date" @click="print"><Loader2 v-if="printing" class="animate-spin" /><FileDown v-else />{{ $t("Скачать PDF") }}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
