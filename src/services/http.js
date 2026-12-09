import axios from "axios";
import { Notify } from "quasar";
import { ApiUrl } from "@/services/api";
import { logout } from "@/services/authService";
import router from "@/router";
import { pending } from "@/services/loading";

// Токен добавляется только к запросам на наш API (не к presigned PUT в S3).
const isApi = (config) => config.url?.startsWith(ApiUrl);
const isGet = (config) => isApi(config) && config.method === "get";

axios.interceptors.request.use((config) => {
  if (isGet(config)) pending.value++;
  const token = localStorage.getItem("accessToken");
  if (token && isApi(config)) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// На 401 — один раз обновить токен и повторить запрос; параллельные запросы ждут один refresh.
let refreshing = null;
const done = (config) => isGet(config) && pending.value > 0 && pending.value--;

axios.interceptors.response.use((response) => {
  done(response.config);
  return response;
}, async (error) => {
  const { config, response } = error;
  if (config) done(config);
  if (!isApi(config) || config.url.includes("/auth/")) throw error;
  if (response?.status !== 401 || config._retried) {
    // Единый тост для любой ошибки API — в компонентах свои тосты ошибок не нужны.
    Notify.create({ type: "negative", message: response?.data?.message || response?.data?.error || "Сервер недоступен" });
    throw error;
  }

  config._retried = true;
  try {
    refreshing ??= axios
      .post(`${ApiUrl}/auth/refresh`, { refreshToken: localStorage.getItem("refreshToken") })
      .finally(() => (refreshing = null));
    localStorage.setItem("accessToken", (await refreshing).data.accessToken);
    return axios(config);
  } catch {
    await logout();
    router.push("/login");
    throw error;
  }
});
