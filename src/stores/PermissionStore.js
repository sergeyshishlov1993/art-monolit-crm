import { defineStore } from "pinia";
import { ref } from "vue";

// Единственный источник прав в UI. isOwner — всегда boolean.
export const usePermissionStore = defineStore("permissions", () => {
  const permissions = ref(JSON.parse(localStorage.getItem("permissions") || "[]"));
  const isOwner = ref(localStorage.getItem("isOwner") === "true");
  const isCollapsed = ref(true);

  function setAuth(newPermissions, owner) {
    permissions.value = newPermissions;
    isOwner.value = !!owner;
    localStorage.setItem("permissions", JSON.stringify(newPermissions));
    localStorage.setItem("isOwner", String(!!owner));
  }

  function clear() {
    permissions.value = [];
    isOwner.value = false;
  }

  // Владелец может всё — как на бэке.
  const hasPermission = (permission) => isOwner.value || permissions.value.includes(permission);

  return { permissions, isOwner, isCollapsed, setAuth, clear, hasPermission };
});
