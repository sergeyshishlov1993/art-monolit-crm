<script setup lang="ts">
import { ref, computed } from "vue";
import { useRouter } from "vue-router";
import type { RouteRecordNameGeneric } from "vue-router";
import { useQuasar } from "quasar";
import { usePermissionStore } from "@/stores/PermissionStore";
import { useUserStore } from "@/stores/User";
import { logout } from "@/services/authService";
import { toggleTheme } from "@/services/theme";
import IconLogo from "@/assets/icons/IconLogo.vue";

const $q = useQuasar();
const router = useRouter();
const permissionStore = usePermissionStore();
const userStore = useUserStore();
const mini = ref(localStorage.getItem("drawerMini") === "true");
const drawer = ref(false);

// Пункт меню; match — имена маршрутов, на которых пункт активен
const nav: { to: string; label: string; icon: string; can: string; match?: RouteRecordNameGeneric[] }[] = [
  { to: "/orders", label: "Заказы", icon: "receipt_long", can: "orders", match: ["orders", "orders-create", "readOrder"] },
  { to: "/calculate", label: "Просчёты", icon: "calculate", can: "calculation", match: ["calculate", "calculate-create"] },
  { to: "/warehouse", label: "Склад", icon: "inventory_2", can: "warehouse" },
  { to: "/arrival", label: "Приход", icon: "local_shipping", can: "arrival" },
  { to: "/defective", label: "Брак", icon: "report", can: "defective" },
  { to: "/materials", label: "Материалы", icon: "category", can: "materials" },
];
const items = computed(() => nav.filter((item) => permissionStore.hasPermission(item.can)));

const isMini = computed(() => mini.value && $q.screen.gt.sm);
const toggleMini = () => localStorage.setItem("drawerMini", String((mini.value = !mini.value)));

async function logoutUser() {
  await logout();
  router.push("/login");
}
</script>

<template>
  <q-layout view="lHh LpR lFf">
    <q-header v-if="$q.screen.lt.md" class="app-header" bordered>
      <q-toolbar>
        <q-btn flat round icon="menu" @click="drawer = !drawer" />
        <q-toolbar-title class="app-header__title">ART Monolit</q-toolbar-title>
      </q-toolbar>
    </q-header>

    <q-drawer
      v-model="drawer"
      show-if-above
      :mini="isMini"
      :width="220"
      :mini-width="60"
      :breakpoint="1024"
      class="app-drawer"
    >
      <div class="column full-height no-wrap">
        <div class="brand" :class="{ 'brand--mini': isMini }">
          <IconLogo v-if="!isMini" class="brand__logo" />
          <div v-if="!isMini" class="brand__name">ART Monolit</div>
          <q-btn
            v-if="$q.screen.gt.sm"
            flat
            round
            dense
            size="sm"
            class="brand__toggle"
            :icon="mini ? 'left_panel_open' : 'left_panel_close'"
            @click="toggleMini"
          >
            <q-tooltip anchor="center right" self="center left">{{ mini ? "Развернуть меню" : "Свернуть меню" }}</q-tooltip>
          </q-btn>
        </div>

        <q-list class="nav q-px-sm">
          <q-item
            v-for="item in items"
            :key="item.to"
            :to="item.to"
            :active="item.match?.includes($route.name) || $route.path === item.to"
            active-class="nav__item--active"
            class="nav__item"
            clickable
          >
            <q-item-section avatar><q-icon :name="item.icon" size="20px" /></q-item-section>
            <q-item-section>{{ item.label }}</q-item-section>
            <q-tooltip v-if="isMini" anchor="center right" self="center left">{{ item.label }}</q-tooltip>
          </q-item>
        </q-list>

        <q-space />

        <q-list class="nav q-px-sm q-pb-md">
          <q-item v-if="permissionStore.isOwner" to="/owner" class="nav__item" active-class="nav__item--active" clickable>
            <q-item-section avatar><q-icon name="admin_panel_settings" size="20px" /></q-item-section>
            <q-item-section>Владелец</q-item-section>
            <q-tooltip v-if="isMini" anchor="center right" self="center left">Владелец</q-tooltip>
          </q-item>
          <q-item class="nav__item" clickable @click="toggleTheme">
            <q-item-section avatar>
              <q-icon :name="$q.dark.isActive ? 'light_mode' : 'dark_mode'" size="20px" />
            </q-item-section>
            <q-item-section>{{ $q.dark.isActive ? "Светлая тема" : "Тёмная тема" }}</q-item-section>
          </q-item>

          <q-separator class="q-my-sm" />

          <q-item class="nav__item" :clickable="isMini">
            <q-menu v-if="isMini" anchor="top right" self="bottom left">
              <q-list>
                <q-item-label header>{{ userStore.user?.name }}</q-item-label>
                <q-item v-close-popup clickable @click="logoutUser">
                  <q-item-section avatar><q-icon name="logout" /></q-item-section>
                  <q-item-section>Выйти</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
            <q-item-section avatar>
              <q-avatar size="28px" class="avatar">
                {{ userStore.user?.name?.[0]?.toUpperCase() }}
              </q-avatar>
            </q-item-section>
            <q-item-section>
              <q-item-label class="ellipsis">{{ userStore.user?.name }}</q-item-label>
              <q-item-label caption class="ellipsis">{{ userStore.user?.address }}</q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-btn flat round dense icon="logout" @click="logoutUser"><q-tooltip>Выйти</q-tooltip></q-btn>
            </q-item-section>
          </q-item>
        </q-list>
      </div>
    </q-drawer>

    <q-page-container>
      <q-page class="app-page">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </q-page>
    </q-page-container>
  </q-layout>
</template>

<style scoped lang="scss">
.app-header {
  background: var(--bg);
  color: var(--text);

  &__title {
    font-size: 15px;
    font-weight: 500;
  }
}

:deep(.app-drawer) {
  background: var(--sidebar);
  border-right: 1px solid var(--border);
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 60px;
  padding: 14px 12px 14px 16px;

  &--mini {
    justify-content: center;
    padding: 14px 0;
  }
  &__toggle {
    margin-left: auto;
    color: var(--muted);
  }
  &__logo {
    width: 22px;
    height: 22px;
    flex-shrink: 0;
  }
  &__name {
    font-weight: 500;
    font-size: 15px;
    white-space: nowrap;
  }
}

.nav__item {
  border-radius: 6px;
  min-height: 38px;
  padding: 6px 10px;
  margin-bottom: 2px;
  color: var(--muted);
  font-size: 14px;

  :deep(.q-item__section--avatar) {
    min-width: 34px;
  }
  &:hover {
    color: var(--text);
  }
  &--active {
    color: var(--text);
    background: var(--hover);
    box-shadow: inset 2px 0 0 var(--gold);

    :deep(.q-icon) {
      color: var(--gold);
    }
  }
}

.avatar {
  background: var(--hover);
  color: var(--text);
  font-size: 12px;
  font-weight: 500;
}

.app-page {
  padding: 20px 28px;
  max-width: 1600px;
  margin: 0 auto;
}
@media (max-width: 600px) {
  .app-page {
    padding: 12px;
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.12s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
