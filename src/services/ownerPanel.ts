import axios from "axios";
import { ApiUrl } from "@/services/api";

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
}
export interface Analytics {
  totals: {
    revenue: number;
    orders: number;
    avgCheck: number;
    received: number; // предоплаты + вся сумма заказов с отметкой «Оплачен»
    awaiting: number; // остаток к оплате по неоплаченным
    paid: number; // сколько заказов отмечены «Оплачен»
    aiGenerations: number;
    aiCost: number;
  };
  byMonth: { month: string; orders: number; revenue: number }[];
  byStore: Row[];
  bySource: Row[];
  byStatus: (Row & { status: string | null })[]; // все заказы периода, отменённые тоже
  calculations: { count: number; sum: number; converted: number; convertedSum: number; byStore: Row[]; bySource: Row[] };
  managers: ManagerRow[];
}
export const fetchAnalytics = async (from: string, to: string) =>
  (await axios.get<Analytics>(`${ApiUrl}/owner/analytics`, { params: { from, to } })).data;

export type BotName = "status" | "orders" | "warehouse";
export interface Settings {
  tokens: Record<BotName, string | null>; // только последние 4 символа
  allowedChatIds: string;
  masterPrompt: string;
  defaultMasterPrompt: string;
}
export const fetchSettings = async () => (await axios.get<Settings>(`${ApiUrl}/owner/settings`)).data;
export const saveSettings = (body: { tokens?: Partial<Record<BotName, string>>; allowedChatIds?: string; masterPrompt?: string }) =>
  axios.put(`${ApiUrl}/owner/settings`, body);
