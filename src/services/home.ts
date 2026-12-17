import axios from "axios";
import { ApiUrl } from "@/services/api";
import type { PreOrder } from "@/types/api";

interface HomeOrder {
  id: string;
  order_number: string;
  name: string | null;
  first_name?: string | null;
  second_name?: string | null;
  storeAddress: string | null;
}
export interface HomeStone {
  id: string;
  name: string | null;
  length: string | null;
  width: string | null;
  thickness: string | null;
  quantity: number | null;
}
// Сводка главной: приходят только блоки, на которые у сотрудника есть права.
export interface HomeData {
  stuckDays: number;
  callbacks?: Pick<PreOrder, "id" | "number" | "name" | "first_name" | "second_name" | "phone" | "callbackAt">[];
  stuck?: (HomeOrder & { status: string; days: number })[];
  overdue?: (HomeOrder & { readyDate: string })[];
  installations?: (HomeOrder & { address: string | null; installDate: string; installTime: string | null })[];
  debt?: { orders: number; sum: number };
  shortage?: (HomeOrder & { missing: { name: string | null; deficit: number }[] })[];
  lowStock?: HomeStone[];
  arrival?: HomeStone[];
  defective?: HomeStone[];
}

export const HOME_PERMISSIONS = ["orders", "can_write_orders", "calculation", "materials", "warehouse", "arrival", "defective"];
export const fetchHome = async () => (await axios.get<HomeData>(`${ApiUrl}/home`)).data;
