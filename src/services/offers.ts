import axios from "axios";
import { ApiUrl } from "@/services/api";

// Предложение клиенту по просчёту: что отправлено сейчас и что добавлено.
export interface OfferState {
  token: string | null; // null — ещё не отправляли
  photos: { key: string; url: string }[]; // ИИ-фото, добавленные менеджером
  product: { name: string; imageUrl: string } | null; // памятник из заявки с сайта
  total: number; // сумма сохранённого просчёта
  publishedTotal: number | null; // сумма, которую видит клиент
  publishedAt: string | null;
  openedAt: string | null;
}

// Что видит клиент по ссылке /offer/<token>.
export interface PublicOffer {
  number: number;
  name: string | null;
  product: { name: string; imageUrl: string } | null;
  mockups: string[];
  photos: string[];
  materials: { name: string; price: number; quantity: number; sum: number }[];
  works: { name: string; sum: number }[];
  services: { name: string; sum: number }[];
  total: number;
  publishedAt: string;
  storeAddress: string | null;
  phone: string | null;
  site: string;
}

const url = (preOrderId: string) => `${ApiUrl}/pre-orders/${preOrderId}/offer`;

export const offerLink = (token: string) => `${location.origin}/offer/${token}`;
export const fetchOffer = async (preOrderId: string) => (await axios.get<OfferState>(url(preOrderId))).data;
// mockups, photos — ключи картинок в хранилище. Ссылка при повторной отправке прежняя.
export const publishOffer = async (preOrderId: string, body: { product: boolean; mockups: string[]; photos: string[] }) =>
  (await axios.put<OfferState>(url(preOrderId), body)).data;
export const addOfferPhoto = async (preOrderId: string, key: string) =>
  (await axios.post<OfferState>(`${url(preOrderId)}/photos`, { key })).data;
export const removeOfferPhoto = async (preOrderId: string, key: string) =>
  (await axios.delete<OfferState>(`${url(preOrderId)}/photos`, { params: { key } })).data;
