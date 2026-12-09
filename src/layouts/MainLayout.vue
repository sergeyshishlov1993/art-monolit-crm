<script setup>
import { ref, computed } from "vue";
import { useRouter } from "vue-router";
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

const nav = [
  { to: "/orders", label: "Заказы", icon: "receipt_long", can: "orders", match: ["orders", "orders-create", "readOrder"] },
  { to: "/calculate", label: "Просчёты", icon: "calculate", can: "calculation", match: ["calculate", "calculate-create"] },
  { to: "/warehouse", label: "Склад", icon: "inventory_2", can: "warehouse" },
  { to: "/arrival", label: "Приход", icon: "local_shipping", can: "arrival" },
  { to: "/defective", label: "Брак", icon: "report", can: "defective" },
  { to: "/materials", label: "Материалы", icon: "category", can: "materials" },
];
const items = computed(() => nav.filter((item) => permissionStore.hasPermission(item.can)));

const toggleMini = () => localStorage.setItem("drawerMini", (mini.value = !mini.value));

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
        <q-toolbar-title class="text-weight-semibold">ART Monolit</q-toolbar-title>
      </q-toolbar>
    </q-header>

    <q-drawer
      v-model="drawer"
      show-if-above
      :mini="mini && $q.screen.gt.sm"
      :width="236"
      :mini-width="72"
      :breakpoint="1024"
      class="app-drawer"
    >
      <div class="column full-height no-wrap">
        <div class="brand">
          <IconLogo class="brand__logo" />
          <div v-if="!mini" class="brand__name">ART Monolit<span>CRM</span></div>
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
            <q-item-section avatar><q-icon :name="item.icon" size="22px" /></q-item-section>
            <q-item-section>{{ item.label }}</q-item-section>
            <q-tooltip v-if="mini" anchor="center right" self="center left">{{ item.label }}</q-tooltip>
          </q-item>
        </q-list>

        <q-space />

        <q-list class="nav q-px-sm q-pb-md">
          <q-item v-if="permissionStore.isOwner" to="/owner" class="nav__item" active-class="nav__item--active" clickable>
            <q-item-section avatar><q-icon name="admin_panel_settings" size="22px" /></q-item-section>
            <q-item-section>Владелец</q-item-section>
          </q-item>
          <q-item class="nav__item" clickable @click="toggleTheme">
            <q-item-section avatar>
              <q-icon :name="$q.dark.isActive ? 'light_mode' : 'dark_mode'" size="22px" />
            </q-item-section>
            <q-item-section>{{ $q.dark.isActive ? "Светлая тема" : "Тёмная тема" }}</q-item-section>
          </q-item>
          <q-item v-if="$q.screen.gt.sm" class="nav__item" clickable @click="toggleMini">
            <q-item-section avatar>
              <q-icon :name="mini ? 'left_panel_open' : 'left_panel_close'" size="22px" />
            </q-item-section>
            <q-item-section>Свернуть меню</q-item-section>
          </q-item>

          <q-separator class="q-my-sm" />

          <q-item class="nav__item">
            <q-item-section avatar>
              <q-avatar size="32px" color="primary" text-color="black" class="text-weight-bold">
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
  background: var(--surface);
  color: var(--text);
}

:deep(.app-drawer) {
  background: var(--surface);
  border-right: 1px solid var(--border);
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 20px 18px 24px;

  &__logo {
    width: 36px;
    height: 36px;
    flex-shrink: 0;
  }
  &__name {
    font-weight: 700;
    font-size: 15px;
    white-space: nowrap;
    span {
      margin-left: 6px;
      color: var(--gold);
    }
  }
}

.nav__item {
  border-radius: 10px;
  min-height: 42px;
  margin-bottom: 2px;
  color: var(--muted);
  font-weight: 500;

  :deep(.q-item__section--avatar) {
    min-width: 40px;
  }
  &:hover {
    color: var(--text);
  }
  &--active {
    color: var(--gold);
    background: var(--gold-soft);
  }
}

.app-page {
  padding: 28px 32px;
  max-width: 1600px;
  margin: 0 auto;
}
@media (max-width: 600px) {
  .app-page {
    padding: 16px;
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
