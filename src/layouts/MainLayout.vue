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
      :width="220"
      :mini-width="60"
      :breakpoint="1024"
      class="app-drawer"
    >
      <div class="column full-height no-wrap">
        <div class="brand">
          <IconLogo class="brand__logo" />
          <div v-if="!mini" class="brand__name">ART Monolit</div>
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
            <q-item-section avatar><q-icon :name="item.icon" size="18px" /></q-item-section>
            <q-item-section>{{ item.label }}</q-item-section>
            <q-tooltip v-if="mini" anchor="center right" self="center left">{{ item.label }}</q-tooltip>
          </q-item>
        </q-list>

        <q-space />

        <q-list class="nav q-px-sm q-pb-md">
          <q-item v-if="permissionStore.isOwner" to="/owner" class="nav__item" active-class="nav__item--active" clickable>
            <q-item-section avatar><q-icon name="admin_panel_settings" size="18px" /></q-item-section>
            <q-item-section>Владелец</q-item-section>
          </q-item>
          <q-item class="nav__item" clickable @click="toggleTheme">
            <q-item-section avatar>
              <q-icon :name="$q.dark.isActive ? 'light_mode' : 'dark_mode'" size="18px" />
            </q-item-section>
            <q-item-section>{{ $q.dark.isActive ? "Светлая тема" : "Тёмная тема" }}</q-item-section>
          </q-item>
          <q-item v-if="$q.screen.gt.sm" class="nav__item" clickable @click="toggleMini">
            <q-item-section avatar>
              <q-icon :name="mini ? 'left_panel_open' : 'left_panel_close'" size="18px" />
            </q-item-section>
            <q-item-section>Свернуть меню</q-item-section>
          </q-item>

          <q-separator class="q-my-sm" />

          <q-item class="nav__item">
            <q-item-section avatar>
              <q-avatar size="26px" class="avatar">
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
}

:deep(.app-drawer) {
  background: var(--bg);
  border-right: 1px solid var(--border);
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 16px 18px;

  &__logo {
    width: 22px;
    height: 22px;
    flex-shrink: 0;
  }
  &__name {
    font-weight: 500;
    font-size: 13px;
    white-space: nowrap;
  }
}

.nav__item {
  border-radius: 6px;
  min-height: 32px;
  padding: 4px 8px;
  margin-bottom: 1px;
  color: var(--muted);
  font-size: 13px;

  :deep(.q-item__section--avatar) {
    min-width: 30px;
  }
  &:hover {
    color: var(--text);
  }
  &--active {
    color: var(--text);
    background: var(--hover);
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
