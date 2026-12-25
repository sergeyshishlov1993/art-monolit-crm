import axios from "axios";
import { ApiUrl } from "@/services/api";
import type { Mockup } from "@/utils/mockup";

// Черновики конструктора макета на сервере CRM. Каждый видит свои, владелец — все.
const url = `${ApiUrl}/mockup-drafts`;

export interface DraftListItem {
  id: string;
  name: string;
  previewUrl: string | null;
  author: string | null;
  updatedAt: string;
  mine: boolean; // можно открыть и править в конструкторе
  data?: Mockup; // только у макетов просчёта
  variant?: number; // номер варианта просчёта
}

// Без параметров — свои черновики; с preOrderId — предварительные макеты просчёта (видят все).
export const fetchDrafts = async (params?: { preOrderId: string }) =>
  (await axios.get<{ drafts: DraftListItem[] }>(url, { params })).data.drafts;
// Макеты выбранных вариантов просчёта; variants нет — все.
export const ofVariants = (drafts: DraftListItem[], variants?: number[] | null) =>
  variants ? drafts.filter((d) => variants.includes(d.variant ?? 1)) : drafts;
// Есть ли у просчёта предварительный макет — от этого зависит, показывать ли вкладку в заказе.
export const hasPreliminaryMockup = async (preOrderId: string | null | undefined, variants?: number[] | null) =>
  !!preOrderId && ofVariants(await fetchDrafts({ preOrderId }).catch(() => []), variants).length > 0;

export const fetchDraft = async (id: string) =>
  (await axios.get<{ draft: { id: string; data: Mockup } }>(`${url}/${id}`))
    .data.draft;
export const createDraft = async (draft: { name: string; data: Mockup; preOrderId?: string; variant?: number }) =>
  (await axios.post<{ draft: { id: string } }>(url, { draft })).data.draft;
export const updateDraft = (id: string, draft: { name: string; data: Mockup }) =>
  axios.put(`${url}/${id}`, { draft });
// 404 — уже удалён (например, вместе с вариантом просчёта): это не ошибка.
export const deleteDraft = (id: string) =>
  axios.delete(`${url}/${id}`, { validateStatus: (status) => status < 300 || status === 404 });

// Фото черновика — в хранилище, в черновике только ссылка.
// folder: resources — картинка в общий список, journal — ИИ-фото в журнал; с фото и черновиками они не удаляются.
export async function uploadDraftPhoto(file: Blob, onProgress?: (share: number) => void, folder: "" | "resources" | "journal" = "") {
  const ext = file.type.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
  const { data } = await axios.post<{ presignedUrl: string; fileUrl: string; fileKey: string }>(
    `${url}/upload-url`,
    { fileName: `photo.${ext}`, resource: folder === "resources", journal: folder === "journal" },
  );
  await axios.put(data.presignedUrl, file, {
    headers: { "Content-Type": file.type },
    onUploadProgress: (event) => onProgress && event.total && onProgress(event.loaded / event.total),
  });
  return { url: data.fileUrl, key: data.fileKey };
}

export const deleteDraftPhoto = (key: string) =>
  axios.delete(`${url}/photo`, { params: { key } });

// Визуализация на кладбище через GPT: запуск возвращает id, результат забираем опросом (генерация ~30–60 с).
export interface SiteAccessory {
  name: string;
  url: string;
  group?: "landscaping"; // плиты, ограды, майданчики — GPT кладёт их на участок
}
export interface VisualizeRequest {
  mockupKey: string;
  plotKey?: string;
  accessories: SiteAccessory[];
  prompt: string;
  count?: number; // вариантов за раз: 1, 2 или 4
}
export const startVisualization = async (body: VisualizeRequest) =>
  (await axios.post<{ id: string }>(`${url}/visualize`, body)).data.id;
export const fetchVisualization = async (id: string) =>
  (
    await axios.get<{ status: "pending" | "done" | "error"; images?: string[]; image?: string; message?: string }>(
      `${url}/visualize/${id}`,
    )
  ).data;

// Быстрые фразы и шаблоны (с названием) для ИИ-фото — общие для всех; удалить может автор или владелец (mine).
export interface QuickPrompt {
  id: string;
  title: string | null;
  text: string;
  mine: boolean;
}
export const fetchPrompts = async () =>
  (await axios.get<{ prompts: QuickPrompt[] }>(`${url}/prompts`)).data.prompts;
export const savePrompt = async (body: { text: string; title?: string }) =>
  (await axios.post<{ prompt: QuickPrompt }>(`${url}/prompts`, body)).data.prompt;
export const deletePrompt = (id: string) => axios.delete(`${url}/prompts/${id}`);

// Картинки, загруженные в CRM: ресурсы поверх памятника (part) и свои памятники (monument). Общие для всех; удалить может автор или владелец (mine).
export type ResourceKind = "part" | "monument" | "ai";
export interface MockupResource {
  id: string;
  name: string;
  url: string;
  mine: boolean;
}
export const fetchResources = async (kind: ResourceKind) =>
  (await axios.get<{ resources: MockupResource[] }>(`${url}/resources`, { params: { kind } })).data.resources;
export const addResource = async (body: { kind: ResourceKind; fileKey: string; name: string }) =>
  (await axios.post<{ resource: MockupResource }>(`${url}/resources`, body)).data.resource;
export const deleteResource = (id: string) => axios.delete(`${url}/resources/${id}`);

// Журнал ИИ-фото: удачное фото менеджер сохраняет кнопкой, видят все; удалить может автор или владелец (mine). Хранится 90 дней.
export interface JournalItem {
  id: string;
  prompt: string;
  accessories: SiteAccessory[];
  url: string;
  author: string | null;
  createdAt: string;
  mine: boolean;
}
export const fetchJournal = async (before?: string) =>
  (await axios.get<{ items: JournalItem[]; more: boolean }>(`${url}/journal`, { params: before ? { before } : {} })).data;
export const addJournal = async (body: { fileKey: string; prompt: string; accessories: SiteAccessory[] }) =>
  (await axios.post<{ item: JournalItem }>(`${url}/journal`, body)).data.item;
export const deleteJournal = (id: string) => axios.delete(`${url}/journal/${id}`);
