import type { OrderWithRelations } from "@/types/api";
import { formatDay } from "./orderDates";
import { tr } from "@/i18n";

type Burial = Partial<Pick<OrderWithRelations, "burialCemetery" | "burialSection" | "burialRow" | "burialPlot">>;

// «Кладбище: Южное, Участок: 5» — только заполненное.
export const burialText = (o: Burial) =>
  [
    [tr("Кладбище"), o.burialCemetery],
    [tr("Участок"), o.burialSection],
    [tr("Линия"), o.burialRow],
    [tr("Место"), o.burialPlot],
  ]
    .filter(([, value]) => value)
    .map(([label, value]) => `${label}: ${value}`)
    .join(", ");

const filled = (row: { name: string | null }) => !!row.name && row.name !== "Выбрать";
const work = (w: OrderWithRelations["OrderWorks"][number]) => [w.parentTitle, w.name].filter(Boolean).join(": ");

// Текст наряда в цех по разделам, без цен. Перед печатью каждый раздел можно поправить.
export function workshopSections(o: OrderWithRelations) {
  return [
    { title: tr("Готовность"), text: o.readyDate ? formatDay(o.readyDate) : "" },
    { title: tr("Заказчик"), text: [[o.first_name, o.second_name].filter(Boolean).join(" "), o.phone].filter(Boolean).join("\n") },
    {
      title: tr("Умерший"),
      text: o.OrderDeads.map((d) =>
        [
          [d.deadSecondName, d.deadName, d.deadSurName].filter(Boolean).join(" "),
          [d.deadDateBirth, d.deadDateDeath].filter(Boolean).join(" – "),
          d.epitaph && `${tr("Эпитафия")}: ${d.epitaph}`,
        ]
          .filter(Boolean)
          .join("\n"),
      ).join("\n\n"),
    },
    { title: tr("Место захоронения"), text: burialText(o) },
    {
      title: tr("Материалы"),
      text: o.OrderMaterials.filter(filled)
        .map((m) => [m.name, [m.length, m.width, m.thickness].filter(Boolean).join("×"), `${m.quantity ?? 1} ${tr("шт")}`].filter(Boolean).join(" — "))
        .join("\n"),
    },
    { title: tr("Виды работ"), text: o.OrderWorks.filter(filled).map(work).join("\n") },
    { title: tr("Услуги"), text: o.OrderServices.filter(filled).map((s) => s.name).join("\n") },
    { title: tr("Пожелания клиента"), text: o.comment ?? "" },
  ];
}

// Печатаем только картинки: PSD в наряд не вставить.
export const isImageFile = (key: string) => /\.(png|jpe?g|webp|gif|avif|svg)$/i.test(key);
