<script setup lang="ts">
import { computed } from "vue";
import type { Component } from "vue";
import { useRoute } from "vue-router";
import type { RouteRecordNameGeneric } from "vue-router";
import {
  CalendarDays,
  Archive,
  Book,
  Calculator,
  Chart,
  ChevronLeft,
  ChevronRight,
  History,
  Inbox,
  LayoutGrid,
  Package,
  ReceiptText,
  Ruler,
  Settings,
  ShieldCheck,
  TriangleAlert,
  Truck,
} from "@/lib/icons";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { usePermissionStore } from "@/stores/PermissionStore";
import IconLogo from "@/assets/icons/IconLogo.vue";
import { tr } from "@/i18n";

// Меню как в референсе: сверху логотип, ниже разделы; активный пункт — подложка и белая полоска слева.
// На десктопе может быть свёрнуто до иконок, на телефоне — содержимое выезжающей панели.
// mini — показан узким; collapsed — свёрнут в настройках (при наведении раскрывается поверх, кнопка его закрепляет)
const props = defineProps<{ mini?: boolean; collapsible?: boolean; collapsed?: boolean }>();
const emit = defineEmits<{ toggleMini: [] }>();

const route = useRoute();
const permissionStore = usePermissionStore();

// Пункт меню; match — имена маршрутов, на которых пункт активен
type NavItem = { to: string; label: string; icon: Component; can?: string; match?: RouteRecordNameGeneric[] };
const nav: NavItem[][] = [
  [
    { to: "/orders", label: tr("Заказы"), icon: ReceiptText, can: "orders", match: ["orders", "orders-create", "readOrder"] },
    { to: "/installations", label: tr("Установки"), icon: CalendarDays, can: "orders" },
    { to: "/orders/archive", label: tr("Архив заказов"), icon: Archive, can: "orders" },
    { to: "/calculate", label: tr("Просчёты"), icon: Calculator, can: "calculation", match: ["calculate", "calculate-create"] },
    { to: "/site-leads", label: tr("Заявки с сайта"), icon: Inbox, can: "calculation" },
    { to: "/constructor", label: tr("Конструктор"), icon: Ruler, can: "can_write_orders" },
  ],
  [
    { to: "/warehouse", label: tr("Склад"), icon: Package, can: "warehouse" },
    { to: "/arrival", label: tr("Приход"), icon: Truck, can: "arrival" },
    { to: "/defective", label: tr("Брак"), icon: TriangleAlert, can: "defective" },
    { to: "/materials", label: tr("Материалы"), icon: LayoutGrid, can: "materials" },
  ],
];
// Группы без доступных пунктов не показываем; разделы владельца — отдельной группой только у владельца
const groups = computed(() => [
  ...nav.map((group) => group.filter((item) => permissionStore.hasPermission(item.can!))).filter((group) => group.length),
  ...(permissionStore.isOwner
    ? [
        [
          { to: "/owner", label: tr("Владелец"), icon: ShieldCheck },
          { to: "/analytics", label: tr("Аналитика"), icon: Chart },
          { to: "/logs", label: tr("Журналы"), icon: History },
          { to: "/settings", label: tr("Настройки"), icon: Settings },
        ],
      ]
    : []),
  // Документация — всем: каждый видит в ней свою часть.
  [{ to: "/docs", label: tr("Документация"), icon: Book }],
]);
const isActive = (item: NavItem) => !!item.match?.includes(route.name) || route.path === item.to;

const itemClass = (active: boolean) => [
  "relative flex h-12 w-full items-center gap-3 rounded-xl px-3.5 text-[15px] font-medium transition-colors",
  props.mini && "justify-center px-0",
  active ? "bg-secondary text-foreground" : "text-foreground/80 hover:bg-secondary/70 hover:text-foreground",
];
</script>

<template>
  <div class="flex h-full flex-col">
    <!-- Логотип; пользователь — в меню аккаунта в шапке -->
    <div class="flex items-center gap-3 border-b px-4 py-4" :class="mini && 'flex-col px-2'">
      <RouterLink to="/" class="flex min-w-0 flex-1 items-center gap-3" :class="mini && 'justify-center'" :aria-label="$t('На главную')">
        <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-black ring-1 ring-white/10">
          <IconLogo class="size-9" />
        </span>
        <span v-if="!mini" class="min-w-0 leading-tight">
          <span class="block truncate text-lg font-bold tracking-tight">ART Monolit</span>
          <span class="text-muted-foreground block text-xs">CRM</span>
        </span>
      </RouterLink>
      <!-- В узком меню кнопки нет: шапка той же высоты, что у раскрытого, и пункты не съезжают при наведении -->
      <button
        v-if="collapsible && !mini"
        type="button"
        class="bg-secondary text-muted-foreground hover:text-foreground grid size-8 shrink-0 place-items-center rounded-full border transition-colors"
        :aria-label="collapsed ? $t('Закрепить меню') : $t('Свернуть меню')"
        @click="emit('toggleMini')"
      >
        <component :is="collapsed ? ChevronRight : ChevronLeft" class="size-4" />
      </button>
    </div>

    <nav class="flex flex-1 flex-col overflow-y-auto" :aria-label="$t('Разделы')">
      <div v-for="(group, i) in groups" :key="i" class="flex flex-col gap-1 border-b px-3 py-3 last:border-b-0">
        <Tooltip v-for="item in group" :key="item.to" :disabled="!mini">
          <TooltipTrigger as-child>
            <RouterLink :to="item.to" :class="itemClass(isActive(item))" :aria-current="isActive(item) ? 'page' : undefined">
              <span
                v-if="isActive(item)"
                class="bg-foreground absolute top-1/2 -left-3 h-7 w-1 -translate-y-1/2 rounded-r-full"
                aria-hidden="true"
              />
              <component :is="item.icon" class="size-5 shrink-0" />
              <span v-if="!mini" class="truncate">{{ item.label }}</span>
            </RouterLink>
          </TooltipTrigger>
          <TooltipContent side="right">{{ item.label }}</TooltipContent>
        </Tooltip>
      </div>
    </nav>
  </div>
</template>
