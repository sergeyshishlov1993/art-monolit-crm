import axios from "axios";
import { ApiUrl } from "@/services/api";
import type { SiteAccessory } from "@/services/mockupDrafts";

// Предложение клиенту по просчёту: что отправлено сейчас и что добавлено.
export interface OfferState {
  token: string | null; // null — ещё не отправляли
  photos: { key: string; url: string; variant: number }[]; // ИИ-фото, добавленные менеджером
  accessories: SiteAccessory[]; // выбранные аксессуары с сайта
  product: { name: string; imageUrl: string } | null; // памятник из заявки с сайта
  variants: { variant: number; name: string | null; total: number }[]; // суммы сохранённого просчёта
  publishedVariants: { variant: number; name: string | null; total: number }[] | null; // суммы, которые видит клиент
  published: { product: boolean; mockups: number; photos: string[]; accessories: SiteAccessory[]; hidden: string[] } | null; // что сейчас видит клиент
  publishedAt: string | null;
  openedAt: string | null;
}

// Что видит клиент по ссылке /offer/<token>.
export interface PublicOffer {
  number: number;
  name: string | null;
  product: { name: string; imageUrl: string } | null;
  accessories: SiteAccessory[];
  variants: {
    variant: number;
    name?: string | null; // название варианта; в старых предложениях его нет
    mockups: string[];
    photos: string[];
    materials: { name: string; price: number; quantity: number; sum: number }[];
    works: { name: string; sum: number }[];
    services: { name: string; sum: number }[];
    total: number;
  }[];
  publishedAt: string;
  storeAddress: string | null;
  phone: string | null;
  site: string;
}

const url = (preOrderId: string) => `${ApiUrl}/pre-orders/${preOrderId}/offer`;

// Мессенджеры запоминают карточку ссылки надолго. Время отправки в адресе — после обновления предложения картинка в чате тоже новая.
export const offerLink = (token: string, publishedAt: string) => `${location.origin}/offer/${token}?d=${Date.parse(publishedAt)}`;
export const fetchOffer = async (preOrderId: string) => (await axios.get<OfferState>(url(preOrderId))).data;
// mockups, photos — ключи картинок в хранилище. Токен при повторной отправке прежний: старые ссылки работают.
export const publishOffer = async (preOrderId: string, body: { product: boolean; mockups: string[]; mockupVariants: Record<string, number>; photos: string[]; accessories: SiteAccessory[]; hidden: string[] }) =>
  (await axios.put<OfferState>(url(preOrderId), body)).data;
export const addOfferPhoto = async (preOrderId: string, key: string, accessories: SiteAccessory[], variant?: number) =>
  (await axios.post<OfferState>(`${url(preOrderId)}/photos`, { key, accessories, variant })).data;
export const removeOfferPhoto = async (preOrderId: string, key: string) =>
  (await axios.delete<OfferState>(`${url(preOrderId)}/photos`, { params: { key } })).data;
