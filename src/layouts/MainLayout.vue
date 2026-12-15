<script setup lang="ts">
import { computed, onUnmounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { Check, ChevronDown, ChevronRight, LogOut, Menu, Moon, Sun } from "@/lib/icons";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import IconButton from "@/components/base/IconButton.vue";
import { logout } from "@/services/authService";
import { pending } from "@/services/loading";
import { isDark, toggleTheme } from "@/services/theme";
import { useUserStore } from "@/stores/User";
import AppSidebar from "./AppSidebar.vue";
import UserAvatar from "./UserAvatar.vue";
import NotificationBell from "./NotificationBell.vue";
import ConfirmDialog from "@/components/ConfirmDialog.vue";
import { LOCALES, locale, setLocale, tr } from "@/i18n";

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const mini = ref(localStorage.getItem("drawerMini") === "true");
const mobileMenu = ref(false);

const toggleMini = () => localStorage.setItem("drawerMini", String((mini.value = !mini.value)));
// Свёрнутое меню раскрывается при наведении — поверх контента, без сдвига страницы
const hovered = ref(false);
const expanded = computed(() => !mini.value || hovered.value);

// Хлебные крошки: Главная → родительский раздел (если есть) → текущая страница
const crumbs = computed(() => {
  const parent = route.meta.parent ? router.resolve({ name: route.meta.parent }) : null;
  return [
    { title: tr("Главная"), to: "/" },
    ...(parent ? [{ title: parent.meta.title, to: parent.path }] : []),
    ...(route.name !== "Hello" ? [{ title: route.meta.title, to: "" }] : []),
  ];
});

async function logoutUser() {
  await logout();
  router.push("/login");
}
// Переход между экранами: полоса сверху, пока грузится код страницы (ленивые маршруты)
const navigating = ref(false);
// хуки снимаются при размонтировании (после выхода и входа слой создаётся заново)
const stopHooks = [
  router.beforeEach(() => void (navigating.value = true)),
  router.afterEach(() => {
    navigating.value = false;
    mobileMenu.value = false; // телефон: закрыть меню после перехода
  }),
  router.onError(() => (navigating.value = false)),
];
onUnmounted(() => stopHooks.forEach((stop) => stop()));
</script>

<template>
  <TooltipProvider :delay-duration="200">
    <!-- Полоса загрузки сверху, пока идут запросы к API -->
    <div v-if="pending || navigating" class="app-progress" role="progressbar" :aria-label="$t('Загрузка')" />

    <div class="flex min-h-screen gap-4 p-3 lg:p-4">
      <div
        class="sticky top-4 z-40 h-[calc(100vh-2rem)] shrink-0 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] max-lg:hidden"
        :class="mini ? 'w-[84px]' : 'w-[272px]'"
      >
        <aside
          class="glass absolute inset-y-0 left-0 overflow-hidden rounded-[22px] transition-[width,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          :class="[expanded ? 'w-[272px]' : 'w-[84px]', mini && hovered && 'shadow-2xl']"
          @mouseenter="hovered = true"
          @mouseleave="hovered = false"
        >
          <AppSidebar :mini="!expanded" :collapsed="mini" collapsible @toggle-mini="toggleMini" />
        </aside>
      </div>

      <div class="flex min-w-0 flex-1 flex-col gap-4">
        <!-- Шапка как в референсе: заголовок с крошками слева, тема и аккаунт справа -->
        <header class="glass relative flex h-[68px] shrink-0 items-center gap-3 rounded-[22px] px-4 max-sm:gap-2 lg:px-6">
          <button
            type="button"
            class="hover:bg-secondary grid size-10 place-items-center rounded-xl lg:hidden"
            :aria-label="$t('Открыть меню')"
            @click="mobileMenu = true"
          >
            <Menu class="size-5" />
          </button>
          <h1 class="truncate text-xl font-semibold tracking-tight">{{ route.meta.title }}</h1>
          <nav class="text-muted-foreground flex min-w-0 items-center gap-1.5 text-xs max-md:hidden" :aria-label="$t('Хлебные крошки')">
            <template v-for="(crumb, i) in crumbs" :key="i">
              <ChevronRight v-if="i" class="size-3.5 shrink-0" />
              <RouterLink v-if="crumb.to && i < crumbs.length - 1" :to="crumb.to" class="hover:text-foreground truncate">
                {{ crumb.title }}
              </RouterLink>
              <span v-else class="text-foreground truncate font-medium" aria-current="page">{{ crumb.title }}</span>
            </template>
          </nav>

          <div class="ml-auto flex items-center gap-2 max-sm:gap-0">
            <NotificationBell />
            <IconButton :icon="isDark ? Sun : Moon" :label="isDark ? $t('Светлая тема') : $t('Тёмная тема')" @click="toggleTheme" />
            <DropdownMenu>
              <DropdownMenuTrigger
                class="text-muted-foreground hover:text-foreground hover:bg-secondary inline-flex size-8 items-center justify-center rounded-full text-xs font-semibold transition-colors"
                :aria-label="$t('Язык: {0}', [LOCALES.find((l) => l.value === locale)?.label])"
              >
                {{ locale === "uk" ? "UA" : "RU" }}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem v-for="l in LOCALES" :key="l.value" :lang="l.value" @select="setLocale(l.value)">
                  <Check :class="l.value !== locale && 'invisible'" />{{ l.label }}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <span class="bg-border mx-1 h-6 w-px max-sm:hidden" aria-hidden="true" />
            <DropdownMenu>
              <DropdownMenuTrigger
                class="hover:bg-secondary flex items-center gap-2.5 rounded-xl py-1.5 pr-2 pl-1.5 text-sm font-medium transition-colors"
              >
                <UserAvatar :name="userStore.user?.name" class="size-8 text-sm" online />
                <span class="max-w-40 truncate max-sm:hidden">{{ userStore.user?.name }}</span>
                <ChevronDown class="text-muted-foreground size-4 max-sm:hidden" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" class="w-56">
                <DropdownMenuLabel>
                  <div class="truncate">{{ userStore.user?.name }}</div>
                  <div class="text-muted-foreground truncate text-xs font-normal">{{ $td(userStore.user?.address) }}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" @select="logoutUser"><LogOut />{{ $t("Выйти") }}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main class="glass relative min-w-0 flex-1 rounded-[22px] p-4 lg:p-6">
          <router-view v-slot="{ Component }">
            <!-- Старый экран убирается сразу, новый плавно проявляется: без пустой паузы между ними -->
            <transition name="route" mode="out-in">
              <component :is="Component" />
            </transition>
          </router-view>
        </main>
      </div>
    </div>

    <Sheet v-model:open="mobileMenu">
      <SheetContent side="left" class="w-[288px] p-0">
        <SheetTitle class="sr-only">{{ $t("Меню") }}</SheetTitle>
        <AppSidebar />
      </SheetContent>
    </Sheet>
    <ConfirmDialog />
  </TooltipProvider>
</template>

<style scoped>
.app-progress {
  position: fixed;
  inset: 0 0 auto;
  z-index: 9999;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--primary), transparent); /* цвет темы: светлая полоса в тёмной, тёмная в светлой */
  background-size: 50% 100%;
  background-repeat: no-repeat;
  /* полоса видна, только если загрузка дольше 0.3 с: быстрые запросы не мигают ей (лоадер в таблице и так есть) */
  animation:
    app-progress 1s ease-in-out infinite,
    appear 0.2s ease 0.3s both;
}
@keyframes app-progress {
  from {
    background-position: -50% 0;
  }
  to {
    background-position: 150% 0;
  }
}

/* Смена экрана: старый быстро гаснет, новый выезжает снизу с лёгким размытием */
.route-leave-active {
  transition:
    opacity 0.12s ease-in,
    transform 0.12s ease-in;
}
.route-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
.route-enter-active {
  transition:
    opacity 0.35s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.35s cubic-bezier(0.22, 1, 0.36, 1),
    filter 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.route-enter-from {
  opacity: 0;
  transform: translateY(16px) scale(0.985);
  filter: blur(6px);
}
</style>
