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
}

export const fetchDrafts = async () =>
  (await axios.get<{ drafts: DraftListItem[] }>(url)).data.drafts;
export const fetchDraft = async (id: string) =>
  (await axios.get<{ draft: { id: string; data: Mockup } }>(`${url}/${id}`))
    .data.draft;
export const createDraft = async (draft: { name: string; data: Mockup }) =>
  (await axios.post<{ draft: { id: string } }>(url, { draft })).data.draft;
export const updateDraft = (id: string, draft: { name: string; data: Mockup }) =>
  axios.put(`${url}/${id}`, { draft });
export const deleteDraft = (id: string) => axios.delete(`${url}/${id}`);

// Фото черновика — в хранилище, в черновике только ссылка.
export async function uploadDraftPhoto(file: Blob) {
  const ext = file.type.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
  const { data } = await axios.post<{ presignedUrl: string; fileUrl: string }>(
    `${url}/upload-url`,
    { fileName: `photo.${ext}` },
  );
  await axios.put(data.presignedUrl, file, {
    headers: { "Content-Type": file.type },
  });
  return data.fileUrl;
}
