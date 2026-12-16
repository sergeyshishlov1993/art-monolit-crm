import axios from "axios";
import type { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { toast } from "vue-sonner";
import { ApiUrl } from "@/services/api";
import { logout } from "@/services/authService";
import router from "@/router";
import { pending } from "@/services/loading";
import type { ErrorResponse, MessageResponse, RefreshRequest, RefreshResponse } from "@/types/api";
import { tr, trData } from "@/i18n";

// Конфиг с пометкой повтора после refresh
type RetryConfig = InternalAxiosRequestConfig & { _retried?: boolean };
// Тело ошибки: роуты отвечают { message }, /auth и /owner — { error }
type ApiErrorBody = Partial<MessageResponse & ErrorResponse>;

// Токен добавляется только к запросам на наш API (не к presigned PUT в S3).
const isApi = (config: InternalAxiosRequestConfig) => config.url?.startsWith(ApiUrl);
const isGet = (config: InternalAxiosRequestConfig) => isApi(config) && config.method === "get";

axios.interceptors.request.use((config) => {
  if (isGet(config)) pending.value++;
  const token = localStorage.getItem("accessToken");
  if (token && isApi(config)) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// На 401 — один раз обновить токен и повторить запрос; параллельные запросы ждут один refresh.
let refreshing: Promise<AxiosResponse<RefreshResponse>> | null = null;
const done = (config: InternalAxiosRequestConfig) => isGet(config) && pending.value > 0 && pending.value--;

axios.interceptors.response.use((response) => {
  done(response.config);
  return response;
}, async (error: AxiosError<ApiErrorBody>) => {
  // config у ошибок axios есть всегда; тип допускает undefined, рантайм не меняем
  const { config, response } = error as AxiosError<ApiErrorBody> & { config: RetryConfig };
  if (config) done(config);
  if (!isApi(config) || config.url!.includes("/auth/")) throw error;
  if (response?.status !== 401 || config._retried) {
    // Единый тост для любой ошибки API — в компонентах свои тосты ошибок не нужны.
    // id — текст: одинаковые ошибки массового действия сливаются в один тост
    const message = trData(response?.data?.message || response?.data?.error) || tr("Сервер недоступен");
    toast.error(message, { id: message });
    throw error;
  }

  config._retried = true;
  try {
    refreshing ??= axios
      .post<RefreshResponse>(`${ApiUrl}/auth/refresh`, { refreshToken: localStorage.getItem("refreshToken") } satisfies RefreshRequest)
      .finally(() => (refreshing = null));
    localStorage.setItem("accessToken", (await refreshing).data.accessToken);
    return axios(config);
  } catch {
    await logout();
    router.push("/login");
    throw error;
  }
});
