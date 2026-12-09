import axios from "axios";
import { usePermissionStore } from "@/stores/PermissionStore";
import { useUserStore } from "@/stores/User";
import { ApiUrl } from "@/services/api";

const AUTH_KEYS = ["accessToken", "refreshToken", "permissions", "isOwner", "user"];

export async function login(name, password) {
  const { data } = await axios.post(`${ApiUrl}/auth/login`, { name, password });

  localStorage.setItem("accessToken", data.accessToken);
  localStorage.setItem("refreshToken", data.refreshToken);
  useUserStore().setUser(data.user);
  usePermissionStore().setAuth(data.permissions, data.user.isOwner);

  return data;
}

// Локальное состояние чистится всегда, даже если сервер недоступен.
export async function logout() {
  try {
    await axios.post(`${ApiUrl}/auth/logout`, { refreshToken: localStorage.getItem("refreshToken") });
  } catch (error) {
    console.error("Logout error:", error);
  } finally {
    AUTH_KEYS.forEach((key) => localStorage.removeItem(key));
    usePermissionStore().clear();
    useUserStore().user = null;
  }
}
