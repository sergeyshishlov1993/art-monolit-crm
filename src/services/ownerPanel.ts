import axios from "axios";
import { ApiUrl } from "@/services/api";
import { tr } from "@/i18n";

// Экраны владельца «Аналитика» и «Настройки».
export interface Row {
  name: string;
  orders: number;
  revenue: number;
}
export interface ManagerRow {
  id: string | null;
  name: string;
  orders: number;
  revenue: number;
  calculations: number;
  calculationsSum: number;
  converted: number;
  aiGenerations: number;
  aiCost: number;
  cost: number; // закупка камня со склада
  margin: number; // сумма заказов − закупка
}
export interface StuckOrder {
  id: string;
  orderNumber: string;
  name: string | null;
  status: string;
  storeAddress: string | null;
  days: number;
}
export interface Analytics {
  totals: {
    revenue: number;
    orders: number;
    avgCheck: number;
    received: number; // сумма оплат по заказам периода
    awaiting: number; // остаток к оплате
    paid: number; // сколько заказов оплачены полностью
    cost: number; // закупка камня со склада
    margin: number;
    uncosted: number; // строк материалов без закупочной цены
    aiGenerations: number;
    aiCost: number;
  };
  byMonth: { month: string; orders: number; revenue: number }[];
  byStore: Row[];
  bySource: Row[];
  byStatus: (Row & { status: string | null })[]; // все заказы периода, отменённые тоже
  calculations: {
    count: number;
    sum: number;
    converted: number;
    convertedSum: number;
    rejected: number;
    byStore: Row[];
    bySource: Row[];
    byReason: Row[]; // отказы по причинам: orders — сколько, revenue — сумма просчётов
  };
  managers: ManagerRow[];
  stuck: StuckOrder[]; // застряли сейчас (не зависит от периода)
  stuckDays: number;
}
export const fetchAnalytics = async (from: string, to: string) =>
  (await axios.get<Analytics>(`${ApiUrl}/owner/analytics`, { params: { from, to } })).data;

// План продаж на месяц: факт — сумма заказов месяца без отменённых.
export interface PlanRow {
  key: string;
  name: string;
  plan: number;
  fact: number;
}
export interface SalesPlan {
  month: string;
  managers: PlanRow[];
  stores: PlanRow[];
}
export const fetchPlan = async (month: string) => (await axios.get<SalesPlan>(`${ApiUrl}/owner/analytics/plan`, { params: { month } })).data;
export const savePlan = (body: { month: string; kind: "manager" | "store"; key: string; amount: number }) =>
  axios.put(`${ApiUrl}/owner/analytics/plan`, body);

export type BotName = "status" | "orders" | "warehouse" | "client"; // client — бот для клиентов
// Реквизиты для счёта и акта; не заполнено — пустая строка.
export interface Company {
  name: string;
  code: string;
  iban: string;
  bank: string;
  tax: string;
}
export interface Settings {
  tokens: Record<BotName, string | null>; // только последние 4 символа
  allowedChatIds: string;
  masterPrompt: string;
  defaultMasterPrompt: string;
  stuckDays: number;
  rejectReasons: string[];
  clientPhone: string; // страница клиента: телефон для связи
  clientSite: string; // страница клиента: сайт; пусто — art-monolit.com.ua
  company: Company; // реквизиты для счёта и акта
}
export const fetchSettings = async () => (await axios.get<Settings>(`${ApiUrl}/owner/settings`)).data;
export const saveSettings = (body: {
  tokens?: Partial<Record<BotName, string>>;
  allowedChatIds?: string;
  masterPrompt?: string;
  stuckDays?: number;
  rejectReasons?: string[];
  clientPhone?: string;
  clientSite?: string;
  company?: Company;
}) =>
  axios.put(`${ApiUrl}/owner/settings`, body);

// Выгрузка для бухгалтерии (CSV для Excel): нужен токен, поэтому через axios и blob, а не прямой ссылкой.
export async function downloadExport(from: string, to: string, type: "orders" | "payments") {
  const { data } = await axios.get<Blob>(`${ApiUrl}/owner/analytics/export`, { params: { from, to, type }, responseType: "blob" });
  const url = URL.createObjectURL(data);
  const a = Object.assign(document.createElement("a"), { href: url, download: `${type === "orders" ? tr("заказы") : tr("оплаты")}_${from}_${to}.csv` });
  a.click();
  URL.revokeObjectURL(url);
}
