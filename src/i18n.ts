import { createI18n } from "vue-i18n";
import uk from "@/locales/uk.json";
import { SERVER_TEXTS } from "@/locales/server";

// Два языка: русский (по умолчанию) и украинский. Ключ перевода — сам русский текст, поэтому ru-словаря нет.
// Новый текст: в шаблоне $t("Текст"), в скрипте tr("Текст") и строка в locales/uk.json (полноту проверяет i18n.test.ts).
export type Locale = "ru" | "uk";
export const LOCALES: { value: Locale; label: string }[] = [
  { value: "uk", label: "Українська" },
  { value: "ru", label: "Русский" },
];
export const locale: Locale = globalThis.localStorage?.getItem("locale") === "uk" ? "uk" : "ru";
export const dateLocale = locale === "uk" ? "uk-UA" : "ru-RU";

// Страница перезагружается: часть текстов (колонки таблиц, меню) собирается один раз при загрузке.
export function setLocale(value: Locale) {
  if (value === locale) return;
  localStorage.setItem("locale", value);
  location.reload();
}

// Русские тексты со служебным для vue-i18n символом «@» — единственное, что нужно экранировать.
const ru = {
  "@BotFather: создать бота для клиентов и вставить токен в «Настройки» → «Для клиентов (статус заказа)».":
    "{'@'}BotFather: создать бота для клиентов и вставить токен в «Настройки» → «Для клиентов (статус заказа)».",
  "Новый токен от @BotFather — пусто, чтобы не менять": "Новый токен от {'@'}BotFather — пусто, чтобы не менять",
};

export const i18n = createI18n({
  legacy: false,
  locale: locale as string,
  fallbackLocale: false,
  messages: { ru, uk } as Record<string, Record<string, string>>,
  messageResolver: (messages, key) => (messages as Record<string, string>)[key] ?? null, // в ключах есть точки
  fallbackFormat: true,
  missingWarn: false,
  fallbackWarn: false,
});

const { t } = i18n.global;
export const tr = (key: string, values: unknown[] = []): string => t(key, values);

// Тексты с сервера и из базы (ошибки, уведомления, журнал, статусы): переводим известные, остальные — как есть.
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const patterns = SERVER_TEXTS.map((key) => ({
  key,
  regex: new RegExp(`^${escape(key).replace(/\\\{\d\\\}/g, "(.+?)")}$`, "s"),
}));
export function trData(text: string): string;
export function trData(text: string | null | undefined): string | null | undefined;
export function trData(text: string | null | undefined) {
  if (!text || locale === "ru") return text;
  if (Object.hasOwn(uk, text)) return tr(text);
  for (const { key, regex } of patterns) {
    const match = regex.exec(text);
    if (match) return tr(key, match.slice(1).map((part) => trData(part)));
  }
  return text;
}

// $td в шаблонах — то же, что trData в скрипте
declare module "vue" {
  interface ComponentCustomProperties {
    $td: typeof trData;
  }
}
