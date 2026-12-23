import { tr } from "@/i18n";

// Заявки с сайта: хранятся на сайте, здесь — список, статус и комментарий (меняются и в админке сайта).
export type SiteLeadRow = {
  id: string;
  number: number;
  createdAt: string;
  name: string;
  phone: string;
  message: string | null;
  status: string;
  rejectReason: string | null;
  adminComment: string | null;
  city: string | null;
  utmSource: string | null;
  utmCampaign: string | null;
  productTitle: string | null;
  productImageUrl: string | null;
  preOrderId: string | null;
};
export type SiteLeadPatch = { status?: string; rejectReason?: string; adminComment?: string };

export const STATUS_LABELS: Record<string, string> = {
  NEW: tr("Новая"),
  IN_PROGRESS: tr("В работе"),
  CALCULATION: tr("Просчёт"),
  OFFER: tr("Предложение"),
  ORDERED: tr("Заказ"),
  REJECTED: tr("Отказ"),
};
// Цвета — как у статусов заказов и просчётов (переменная --pill, см. .status-badge).
export const STATUS_COLORS: Record<string, string> = {
  NEW: "#3b82f6",
  IN_PROGRESS: "var(--warning)",
  CALCULATION: "#8b5cf6",
  OFFER: "#06b6d4",
  ORDERED: "var(--success)",
  REJECTED: "var(--destructive)",
};
export const CITY_LABELS: Record<string, string> = {
  cherkasy: tr("Черкаси"),
  zaporizhzhia: "Запоріжжя",
};
