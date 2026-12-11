import axios from "axios";
import { ApiUrl } from "@/services/api";
import type { SiteProduct, VariantCategory } from "@/utils/mockup";

// Готовые памятники с сайта (бэк берёт их вживую с art-monolit.com.ua): поиск и постраничная подгрузка.
export const fetchSiteProducts = async (params: {
  category: VariantCategory | "accessories";
  search: string;
  page: number;
}) =>
  (
    await axios.get<{ products: SiteProduct[]; hasMore: boolean }>(
      `${ApiUrl}/mockup-variants/site`,
      { params },
    )
  ).data;
