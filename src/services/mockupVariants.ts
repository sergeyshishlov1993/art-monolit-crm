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

// Каталоги для выбора картинок — один запрос на открытую вкладку: второе окно показывает их сразу.
const cache = new Map<string, Promise<unknown>>();
function once<T>(key: string, load: () => Promise<T>) {
  if (!cache.has(key))
    cache.set(key, load().catch((error) => {
      cache.delete(key); // не вышло — следующее окно попробует снова
      throw error;
    }));
  return cache.get(key) as Promise<T>;
}
export const fetchAccessories = () =>
  once("accessories", async () =>
    (await fetchSiteProducts({ category: "accessories", search: "", page: 1 })).products.map((p): SiteAccessory => ({ name: p.name, url: p.imageUrl })),
  );

// «Благоустрій» с сайта (плиты, ограды, майданчики) — для ИИ-фото: GPT кладёт их на участок, а не ставит рядом с памятником.
export interface LandscapingCategory {
  slug: string;
  name: string;
}
export const fetchLandscaping = () =>
  once("landscaping", async () =>
    (await axios.get<{ categories: LandscapingCategory[] }>(`${ApiUrl}/mockup-variants/site/landscaping`)).data.categories,
  );
export const fetchLandscapingItems = (sub: string) =>
  once(`landscaping:${sub}`, async () =>
    (
      await axios.get<{ products: SiteProduct[] }>(`${ApiUrl}/mockup-variants/site`, {
        params: { category: "landscaping", sub, search: "", page: 1 },
      })
    ).data.products.map((p): SiteAccessory => ({ name: p.name, url: p.imageUrl, group: "landscaping" })),
  );
