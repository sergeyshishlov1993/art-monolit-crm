import axios from "axios";
import { ApiUrl } from "@/services/api";
import type { SiteAccessory } from "@/services/mockupDrafts";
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

// Каталог аксессуаров — один запрос на открытую вкладку: второе окно показывает его сразу.
let accessories: Promise<SiteAccessory[]> | null = null;
export const fetchAccessories = () =>
  (accessories ??= fetchSiteProducts({ category: "accessories", search: "", page: 1 })
    .then(({ products }) => products.map((p) => ({ name: p.name, url: p.imageUrl })))
    .catch((error) => {
      accessories = null; // не вышло — следующее окно попробует снова
      throw error;
    }));
