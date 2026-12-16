<script setup lang="ts">
import { ref } from "vue";
import axios from "axios";
import { ApiUrl } from "@/services/api";
import { ChevronDown, History, Loader2 } from "@/lib/icons";
import { dateLocale } from "@/i18n";

// «История изменений» заказа: кто и что поменял. Грузится при каждом раскрытии — всегда свежая; блок раскрывается, когда записи пришли.
interface LogItem {
  id: string;
  text: string;
  user: string;
  createdAt: string;
}
const props = defineProps<{ orderId: string }>();
const items = ref<LogItem[] | null>(null);
const loading = ref(false);

const open = ref(false);
async function toggle() {
  if (loading.value) return;
  if (open.value) return (open.value = false);
  loading.value = true;
  try {
    items.value = (await axios.get<{ items: LogItem[] }>(`${ApiUrl}/orders/${props.orderId}/log`)).data.items;
  } finally {
    loading.value = false;
    open.value = true;
  }
}
const when = (d: string) => new Date(d).toLocaleString(dateLocale, { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });
</script>

<template>
  <section class="bg-card rounded-2xl border">
    <button type="button" class="flex w-full items-center gap-2 p-4 text-left font-medium" :aria-expanded="open" @click="toggle">
      <History class="text-muted-foreground size-5" />{{ $t("История изменений") }}
      <Loader2 v-if="loading" class="size-4 animate-spin" />
      <ChevronDown class="text-muted-foreground ml-auto size-4 transition-transform duration-300" :class="open && 'rotate-180'" />
    </button>
    <transition name="fold">
      <div v-if="open" class="grid">
        <div class="border-t px-4 py-3">
          <p v-if="items && !items.length" class="text-muted-foreground text-sm">{{ $t("Записей пока нет — история ведётся с этой версии CRM.") }}</p>
          <ol v-else-if="items" class="flex flex-col gap-3 text-sm">
            <li v-for="i in items" :key="i.id" class="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
              <span class="text-muted-foreground shrink-0 tabular-nums sm:w-32">{{ when(i.createdAt) }}</span>
              <span class="min-w-0 flex-1 break-words">{{ $td(i.text) }}</span>
              <span class="text-muted-foreground shrink-0 text-xs sm:text-sm">{{ i.user }}</span>
            </li>
          </ol>
        </div>
      </div>
    </transition>
  </section>
</template>
