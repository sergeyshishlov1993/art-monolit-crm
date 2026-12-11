import axios from "axios";
import { ApiUrl } from "@/services/api";

// Документация API с бэка (routes/docs.js). Право docs_dev или владелец.
export type ApiAccess = "public" | "auth" | "owner" | string[];
export interface ApiEndpoint {
  group: string;
  method: string;
  path: string;
  access: ApiAccess;
  params?: string;
  query?: string;
  body?: string;
  about: string;
  returns: string;
}
export interface ApiDocs {
  schema: { title: string; text: string[] }[];
  permissions: { key: string; label: string; gives: string }[];
  endpoints: ApiEndpoint[];
}

export const fetchApiDocs = async () => (await axios.get<ApiDocs>(`${ApiUrl}/docs/api`)).data;
