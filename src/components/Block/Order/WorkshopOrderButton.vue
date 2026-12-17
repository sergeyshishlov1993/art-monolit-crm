<script setup lang="ts">
import { ref } from "vue";
import { toast } from "vue-sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import DialogHead from "@/components/base/DialogHead.vue";
import { FileDown, Hammer, Loader2 } from "@/lib/icons";
import { useOrders } from "@/stores/Orders";
import { loadImage } from "@/utils/mockup";
import { downloadPdf } from "@/utils/pdf";
import { isImageFile, workshopSections } from "@/utils/workshopOrder";
import { tr } from "@/i18n";

// «Наряд в цех»: данные сохранённого заказа без цен и согласованный макет из вкладки «Макет». Текст правится перед печатью.
defineOptions({ inheritAttrs: false });
const props = defineProps<{ orderId: string }>();
const store = useOrders();

const open = ref(false);
const loading = ref(false);
const printing = ref(false);
const number = ref("");
const name = ref("");
const sections = ref<{ title: string; text: string }[]>([]);
const mockups = ref<string[]>([]); // ссылки на картинки макета
const skipped = ref(0); // файлы, которые в PDF не вставить (PSD)

async function show() {
  loading.value = true;
  try {
    const order = await store.fetchListRow(props.orderId);
    number.value = order.order_number.toUpperCase();
    name.value = order.name ?? "";
    sections.value = workshopSections(order);
    const files = order.OrderPhotoLinks.filter((p) => p.type === "mockups");
    mockups.value = files.filter((p) => isImageFile(p.fileKey)).map((p) => p.url);
    skipped.value = files.length - mockups.value.length;
    open.value = true;
  } catch (error) {
    console.error("Ошибка загрузки заказа для наряда:", error); // текст ошибки API показывает общий перехватчик axios
  } finally {
    loading.value = false;
  }
}

// pdfmake берёт только JPEG и PNG, поэтому любую картинку перерисовываем в JPEG.
async function toJpeg(url: string) {
  const img = await loadImage(url);
  const scale = Math.min(1, 1800 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.9);
}

async function print() {
  printing.value = true;
  try {
    const images = await Promise.all(mockups.value.map(toJpeg));
    const title = tr("Наряд в цех: заказ №{0}", [number.value]);
    await downloadPdf(
      {
        content: [
          { text: title, fontSize: 16, bold: true },
          { text: name.value, fontSize: 12, margin: [0, 4, 0, 0] },
          ...sections.value
            .filter((s) => s.text.trim())
            .map((s) => ({ stack: [{ text: s.title, bold: true, margin: [0, 0, 0, 3] }, s.text.trim()], margin: [0, 12, 0, 0] })),
          ...images.map((image) => ({ image, fit: [515, 740], alignment: "center", pageBreak: "before" })),
        ],
        defaultStyle: { fontSize: 11 },
      },
      `${tr("Наряд")} ${number.value}.pdf`,
    );
  } catch (error) {
    console.error("Ошибка печати наряда:", error);
    toast.error(tr("Не удалось собрать файл"));
  } finally {
    printing.value = false;
  }
}
</script>

<template>
  <Button v-bind="$attrs" variant="outline" :disabled="loading" @click="show">
    <Loader2 v-if="loading" class="animate-spin" /><Hammer v-else />{{ $t("Наряд в цех") }}
  </Button>

  <Dialog v-model:open="open">
    <DialogContent class="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
      <DialogHead
        :icon="Hammer"
        :title="$t('Наряд в цех: заказ №{0}', [number])"
        :description="$t('Данные сохранённого заказа, без цен. Правки здесь меняют только наряд.')"
      />
      <label v-for="s in sections" :key="s.title" class="flex flex-col gap-1.5 text-sm">
        {{ s.title }}
        <Textarea v-model="s.text" class="min-h-10" :rows="Math.min(8, s.text.split('\n').length)" />
      </label>
      <div class="flex flex-col gap-2 text-sm">
        {{ $t("Макет") }}
        <div v-if="mockups.length" class="flex flex-wrap gap-2">
          <img v-for="url in mockups" :key="url" :src="url" :alt="$t('Макет')" class="h-28 rounded-lg border object-contain" />
        </div>
        <p v-else class="text-warning">{{ $t("Во вкладке «Макет» нет картинки — наряд будет без макета.") }}</p>
        <p v-if="skipped" class="text-muted-foreground text-xs">{{ $t("PSD в наряд не вставляется. Добавьте во вкладку «Макет» картинку.") }}</p>
      </div>
      <DialogFooter>
        <Button :disabled="printing" @click="print"><Loader2 v-if="printing" class="animate-spin" /><FileDown v-else />{{ $t("Скачать PDF") }}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
