import { describe, it, expect, beforeEach, vi, type Mock } from "vitest";
import { setActivePinia, createPinia } from "pinia";

// localStorage без jsdom: хватает Map.
const store = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k) : null),
  setItem: (k: string, v: string) => store.set(k, String(v)),
  removeItem: (k: string) => store.delete(k),
} as unknown as Storage; // заглушка: тестам хватает трёх методов

vi.mock("axios", () => ({ default: { post: vi.fn() } }));
const axios = (await import("axios")).default as unknown as { post: Mock }; // axios замокан: post — vi.fn()
const { login, logout } = await import("./authService");
const { usePermissionStore } = await import("@/stores/PermissionStore");

beforeEach(() => {
  store.clear();
  setActivePinia(createPinia());
  axios.post.mockReset();
});

const loginAs = (isOwner: boolean) => {
  axios.post.mockResolvedValueOnce({
    data: { accessToken: "a", refreshToken: "r", permissions: ["orders"], user: { isOwner } },
  });
  return login("u", "p");
};

describe("auth", () => {
  it("isOwner — boolean сразу после логина и после перезагрузки", async () => {
    await loginAs(true);
    expect(usePermissionStore().isOwner).toBe(true);

    setActivePinia(createPinia()); // «перезагрузка»: стор читается из localStorage
    expect(usePermissionStore().isOwner).toBe(true);
  });

  it("не-владелец после перезагрузки остаётся не-владельцем", async () => {
    await loginAs(false);
    setActivePinia(createPinia());
    expect(usePermissionStore().isOwner).toBe(false);
    expect(usePermissionStore().hasPermission("orders")).toBe(true);
    expect(usePermissionStore().hasPermission("arrival")).toBe(false);
  });

  it("logout чистит всё, даже если запрос упал", async () => {
    await loginAs(true);
    axios.post.mockRejectedValueOnce(new Error("network"));
    await logout();

    expect(localStorage.getItem("accessToken")).toBe(null);
    expect(usePermissionStore().isOwner).toBe(false);
    expect(axios.post).toHaveBeenLastCalledWith(expect.stringContaining("/auth/logout"), { refreshToken: "r" });
  });
});
