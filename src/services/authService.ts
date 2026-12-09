import axios from "axios";
import { usePermissionStore } from "@/stores/PermissionStore";
import { useUserStore } from "@/stores/User";
import { ApiUrl } from "@/services/api";
import type { LoginRequest, LoginResponse, LogoutRequest, LogoutResponse } from "@/types/api";

const AUTH_KEYS = ["accessToken", "refreshToken", "permissions", "isOwner", "user"];

export async function login(name: string, password: string): Promise<LoginResponse> {
  const { data } = await axios.post<LoginResponse>(`${ApiUrl}/auth/login`, { name, password } satisfies LoginRequest);

  localStorage.setItem("accessToken", data.accessToken);
  localStorage.setItem("refreshToken", data.refreshToken);
  useUserStore().setUser(data.user);
  usePermissionStore().setAuth(data.permissions, data.user.isOwner);

  return data;
}

// Локальное состояние чистится всегда, даже если сервер недоступен.
export async function logout() {
  try {
    await axios.post<LogoutResponse>(`${ApiUrl}/auth/logout`, { refreshToken: localStorage.getItem("refreshToken") } satisfies LogoutRequest);
  } catch (error) {
    console.error("Logout error:", error);
  } finally {
    AUTH_KEYS.forEach((key) => localStorage.removeItem(key));
    usePermissionStore().clear();
    useUserStore().user = null;
  }
}
