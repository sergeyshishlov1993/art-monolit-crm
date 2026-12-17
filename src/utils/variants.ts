import type { PreOrder, PreOrderWithRelations } from "@/types/api";
import { quantity, round2, toMoney } from "./money";
import { tr } from "@/i18n";

// Варианты просчёта: номер хранится у строк, макетов и ИИ-фото; у просчёта — список номеров по порядку (null — один вариант).
// Менеджер и клиент видят порядковый номер: после удаления «Варианта 2» третий становится вторым.
type PricedRow = { price?: number | string | null; quantity?: number | string | null; variant?: number };

export const variantOf = (item: { variant?: number }) => item.variant ?? 1;
export const variantsOf = (preOrder: Pick<PreOrder, "variants">) => (preOrder.variants?.length ? preOrder.variants : [1]);

// В просчёте все строки — цена × количество.
export const rowsTotal = (rows: PricedRow[]) =>
  round2(rows.reduce((acc, row) => acc + toMoney(row.price) * quantity(row.quantity), 0));

// Подпись варианта: название, иначе порядковый номер.
export const variantLabel = (name: string | null | undefined, index: number) => name?.trim() || tr("Вариант {0}", [index + 1]);

// Сохранённый просчёт по вариантам: номер, подпись, сумма.
export const variantSums = (p: PreOrderWithRelations) =>
  variantsOf(p).map((variant, i) => ({
    variant,
    label: variantLabel(p.variantNames?.[variant], i),
    total: rowsTotal([...p.PreOrderMaterials, ...p.PreOrderServices, ...p.PreOrderWorks].filter((row) => variantOf(row) === variant)),
  }));
