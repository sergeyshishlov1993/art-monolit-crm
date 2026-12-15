<script setup lang="ts">
import { ref, watch } from "vue";
import axios from "axios";
import { toast } from "vue-sonner";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DialogHead from "@/components/base/DialogHead.vue";
import { Loader2, Lock } from "@/lib/icons";
import { ApiUrl } from "@/services/api";

// Ручной бан: ip — null окно закрыто, "" — адрес вводят сами, иначе подставлен из журнала.
const props = defineProps<{ ip: string | null }>();
const emit = defineEmits<{ close: []; saved: [] }>();

const PERIODS = [
  { label: "1 час", hours: 1 },
  { label: "Сутки", hours: 24 },
  { label: "30 дней", hours: 720 },
  { label: "Навсегда", hours: null },
];
const value = ref("");
const hours = ref<number | null>(24);
const busy = ref(false);

watch(
  () => props.ip,
  (ip) => {
    if (ip === null) return;
    value.value = ip;
    hours.value = 24;
  },
);

async function save() {
  busy.value = true;
  try {
    await axios.post(`${ApiUrl}/owner/ip-bans`, { ip: value.value.trim(), hours: hours.value });
    toast.success("IP заблокирован");
    emit("saved");
    emit("close");
  } catch {
    // текст ошибки показывает общий перехватчик axios
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <Dialog :open="ip !== null" @update:open="(open) => !open && emit('close')">
    <DialogContent class="sm:max-w-md">
      <DialogHead :icon="Lock" title="Заблокировать IP" description="С этого адреса CRM и ссылки клиентов перестанут открываться" danger />
      <form class="flex flex-col gap-4" @submit.prevent="save">
        <Input v-model="value" placeholder="203.0.113.5" aria-label="IP-адрес" required />
        <div class="flex flex-wrap gap-2" role="group" aria-label="Срок">
          <Button
            v-for="p in PERIODS"
            :key="p.label"
            type="button"
            size="sm"
            :variant="hours === p.hours ? 'default' : 'secondary'"
            :aria-pressed="hours === p.hours"
            @click="hours = p.hours"
          >
            {{ p.label }}
          </Button>
        </div>
        <DialogFooter>
          <Button type="submit" variant="destructive" :disabled="busy"><Loader2 v-if="busy" class="animate-spin" />Заблокировать</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
