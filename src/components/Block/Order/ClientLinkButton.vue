<script setup lang="ts">
import { ref } from "vue";
import { toast } from "vue-sonner";
import { Button } from "@/components/ui/button";
import { LinkIcon, Loader2 } from "@/lib/icons";
import { useOrders } from "@/stores/Orders";
import { tr } from "@/i18n";

// Ссылка для клиента: статус заказа и макет без входа в CRM. Копируется в буфер.
const props = defineProps<{ orderId: string }>();
const store = useOrders();
const busy = ref(false);

async function copy() {
  busy.value = true;
  try {
    const url = await store.getPublicLink(props.orderId);
    await navigator.clipboard.writeText(url).then(
      () => toast.success(tr("Ссылка скопирована — отправьте клиенту"), { description: url }),
      () => toast.info(tr("Скопируйте ссылку для клиента"), { description: url, duration: 15000 }),
    );
  } catch {
    // текст ошибки API показывает общий перехватчик axios
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <Button variant="outline" class="w-full" :disabled="busy" @click="copy">
    <Loader2 v-if="busy" class="animate-spin" /><LinkIcon v-else />{{ $t("Ссылка клиенту") }}
  </Button>
</template>
