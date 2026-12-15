<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import { Bell } from "@/lib/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { beep, markRead, pollNotifications, type AppNotification } from "@/services/notifications";
import { dateLocale } from "@/i18n";

// Колокольчик рядом с темой: «перезвонить», застрявший заказ, клиент открыл ссылку, новый заказ в магазине.
// Новое — один раз пиликает, дальше висит красная цифра.
const router = useRouter();
const items = ref<AppNotification[]>([]);
const unread = ref(0);
let lastSeen: string | null = null; // id самого свежего уже показанного — звук только на новые
let timer: ReturnType<typeof setInterval>;

async function load() {
  const data = await pollNotifications();
  if (!data) return;
  const newest = data.items[0];
  if (lastSeen !== null && newest && newest.id !== lastSeen && !newest.readAt) beep();
  lastSeen = newest?.id ?? "";
  items.value = data.items;
  unread.value = data.unread;
}

async function open(n: AppNotification) {
  if (!n.readAt) {
    await markRead([n.id]);
    n.readAt = new Date().toISOString();
    unread.value = Math.max(0, unread.value - 1);
  }
  if (n.link) router.push(n.link);
}

async function readAll() {
  await markRead();
  items.value.forEach((n) => (n.readAt ??= new Date().toISOString()));
  unread.value = 0;
}

const when = (d: string) => new Date(d).toLocaleString(dateLocale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

onMounted(() => {
  load();
  timer = setInterval(load, 60_000);
});
onUnmounted(() => clearInterval(timer));
</script>

<template>
  <DropdownMenu @update:open="(o) => o && load()">
    <DropdownMenuTrigger
      class="text-muted-foreground hover:text-foreground hover:bg-secondary relative inline-flex size-8 items-center justify-center rounded-full transition-colors"
      :aria-label="unread ? $t('Уведомления: {0} новых', [unread]) : $t('Уведомления')"
    >
      <Bell class="size-4" />
      <span
        v-if="unread"
        class="bg-destructive absolute -top-0.5 -right-0.5 min-w-4 rounded-full px-1 text-center text-[10px] leading-4 font-semibold text-white"
        aria-hidden="true"
      >{{ unread > 99 ? "99+" : unread }}</span>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" class="w-80 max-w-[calc(100vw-1rem)]">
      <DropdownMenuLabel class="flex items-center justify-between">
        {{ $t("Уведомления") }}
        <button v-if="unread" type="button" class="text-primary text-xs font-normal hover:underline" @click="readAll">{{ $t("Прочитать все") }}</button>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <div class="max-h-96 overflow-y-auto">
        <p v-if="!items.length" class="text-muted-foreground px-2 py-6 text-center text-sm">{{ $t("Пока пусто") }}</p>
        <DropdownMenuItem v-for="n in items" :key="n.id" class="flex flex-col items-start gap-0.5" @select="open(n)">
          <span class="flex w-full items-start gap-2 text-sm" :class="!n.readAt && 'font-medium'">
            <span v-if="!n.readAt" class="bg-destructive mt-1.5 size-2 shrink-0 rounded-full" :aria-label="$t('новое')" />
            <span class="min-w-0 flex-1 break-words">{{ $td(n.title) }}</span>
          </span>
          <span class="text-muted-foreground text-xs" :class="!n.readAt && 'pl-4'">{{ when(n.createdAt) }}</span>
        </DropdownMenuItem>
      </div>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
