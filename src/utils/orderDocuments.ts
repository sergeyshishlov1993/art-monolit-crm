import type { OrderWithRelations } from "@/types/api";
import type { Company } from "@/services/ownerPanel";
import { hryvniasInWords } from "./hryvnias";
import { quantity, round2, toMoney } from "./money";

// Счёт и акт по заказу. Документы для клиента — всегда на украинском, названия позиций — как в заказе.
export type DocumentKind = "invoice" | "act";
type Row = { name: string; quantity: number; price: number; sum: number };
export interface OrderDocument {
  kind: DocumentKind;
  number: string;
  date: string; // ГГГГ-ММ-ДД
  company: Company;
  client: string;
  groups: { title: string; rows: Row[] }[];
  total: number;
  sale: number;
  paid: number;
  note: string; // счёт — назначение платежа, акт — замечания заказчика
}

const row = (name: string, count: number, price: number): Row => ({ name, quantity: count, price, sum: round2(price * count) });
const filled = (r: { name: string | null }) => !!r.name && r.name !== "Выбрать";

export function orderDocument(kind: DocumentKind, o: OrderWithRelations, company: Company, date: string): OrderDocument {
  const groups = [
    {
      title: "Матеріали",
      rows: o.OrderMaterials.filter(filled).map((m) => {
        const size = [m.length, m.width, m.thickness].filter(Boolean).join("×");
        return row(size ? `${m.name} (${size})` : m.name!, quantity(m.quantity), toMoney(m.price));
      }),
    },
    { title: "Роботи", rows: o.OrderWorks.filter(filled).map((w) => row([w.parentTitle, w.name].filter(Boolean).join(": "), 1, toMoney(w.price))) },
    { title: "Послуги", rows: o.OrderServices.filter(filled).map((s) => row(s.name!, 1, toMoney(s.price))) },
  ].filter((g) => g.rows.length);
  const number = o.order_number.toUpperCase();
  return {
    kind,
    number,
    date,
    company: { ...company },
    client: [[o.second_name, o.first_name].filter(Boolean).join(" "), o.phone, o.address].filter(Boolean).join("\n"),
    groups,
    total: round2(groups.flatMap((g) => g.rows).reduce((acc, r) => acc + r.sum, 0)),
    sale: toMoney(o.sale),
    paid: toMoney(o.prepayment),
    note: kind === "invoice" ? `Оплата за замовлення № ${number}` : "",
  };
}
// Итог документа: счёт — остаток к оплате, акт — полная стоимость со скидкой.
export const documentTotal = (d: OrderDocument) => round2(d.total - d.sale - (d.kind === "invoice" ? d.paid : 0));

const GOLD = "#8a6508";
const SOFT = "#5d5d58";
const LINE = "#e3e3df";
const money = (n: number) => n.toLocaleString("uk-UA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const longDate = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("uk-UA", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const blank = (value: string, width = 28) => value.trim() || "_".repeat(width); // незаполненное — линия для ручки
const right = (text: string | number) => ({ text, alignment: "right", noWrap: true });

// Вид — как у образцов в светлом стиле предложения. logo — картинка data:image/png.
export function documentDefinition(d: OrderDocument, logo: string) {
  const invoice = d.kind === "invoice";
  const title = `${invoice ? "Рахунок" : "Акт виконаних робіт"} № ${d.number}`;
  const [us, them] = invoice ? ["Постачальник", "Покупець"] : ["Виконавець", "Замовник"];
  const small = (text: string) => ({ text, color: SOFT, fontSize: 8.5, margin: [0, 0, 0, 3] });
  const totals: [string, string][] = [
    ["Разом", money(d.total)],
    ...(d.sale > 0 ? [["Знижка", `−${money(d.sale)}`] as [string, string]] : []),
    ...(invoice && d.paid > 0 ? [["Сплачено", `−${money(d.paid)}`] as [string, string]] : []),
  ];
  const due = documentTotal(d);
  let index = 0;
  const sign = (who: string) => ({
    stack: [{ text: who, bold: true }, { canvas: [{ type: "line", x1: 0, y1: 26, x2: 225, y2: 26, lineWidth: 0.8 }] }, { ...small("підпис, прізвище та ініціали"), margin: [0, 3, 0, 0] }],
  });

  return {
    info: { title },
    pageMargins: [45, 32, 45, 40],
    content: [
      {
        columns: [
          { image: logo, fit: [52, 50], width: 60 },
          { stack: [{ text: "ART MONOLIT", bold: true, color: GOLD, fontSize: 13, characterSpacing: 1.2 }, { text: "Пам'ятники з граніту", color: SOFT }], margin: [0, 9, 0, 0] },
          { text: "м. Запоріжжя, вул. Космічна, 63\n+380 (50) 852 05 94\nart-monolit.com.ua", alignment: "right", color: SOFT, fontSize: 9, margin: [0, 6, 0, 0] },
        ],
      },
      { canvas: [{ type: "line", x1: 0, y1: 8, x2: 505, y2: 8, lineWidth: 1.6, lineColor: GOLD }] },
      { text: title, fontSize: 18, bold: true, margin: [0, 14, 0, 2] },
      { text: `від ${longDate(d.date)} ${invoice ? "Замовлення" : "До замовлення"} № ${d.number}`, color: SOFT },
      {
        margin: [0, 12, 0, 12],
        table: {
          widths: ["*", "*"],
          body: [
            [
              {
                stack: [
                  small(us),
                  { text: blank(d.company.name), bold: true },
                  `Код: ${blank(d.company.code)}`,
                  `IBAN: ${blank(d.company.iban, 30)}`,
                  `Банк: ${blank(d.company.bank)}`,
                  `Податки: ${blank(d.company.tax, 24)}`,
                ],
              },
              { stack: [small(them), ...d.client.split("\n").map((text, i) => ({ text, bold: i === 0 }))] },
            ],
          ],
        },
        layout: { hLineColor: () => LINE, vLineColor: () => LINE, paddingLeft: () => 10, paddingRight: () => 10, paddingTop: () => 8, paddingBottom: () => 8 },
      },
      ...(invoice ? [] : [{ text: "Виконавець передав, а Замовник прийняв такі вироби, роботи та послуги:", margin: [0, 0, 0, 6] }]),
      {
        table: {
          headerRows: 1,
          dontBreakRows: true,
          widths: [18, "*", "auto", "auto", "auto"],
          body: [
            ["№", "Найменування", right("К-сть"), right("Ціна, грн"), right("Сума, грн")].map((c) => ({ ...(typeof c === "string" ? { text: c } : c), color: SOFT, fontSize: 8.5 })),
            ...d.groups.flatMap((g) => [
              [{ text: g.title, colSpan: 5, color: SOFT, fontSize: 8.5, margin: [0, 4, 0, 0] }, "", "", "", ""],
              ...g.rows.map((r) => [++index, r.name, right(r.quantity.toLocaleString("uk-UA")), right(money(r.price)), right(money(r.sum))]),
            ]),
          ],
        },
        layout: { vLineWidth: () => 0, hLineWidth: (i: number) => (i === 0 ? 0 : i === 1 ? 1.1 : 0.6), hLineColor: (i: number) => (i === 1 ? "#1b1b19" : LINE), paddingTop: () => 4, paddingBottom: () => 4 },
      },
      {
        unbreakable: true,
        stack: [
          {
            margin: [0, 12, 0, 0],
            columns: [
              { width: "*", text: "" },
              {
                width: 250,
                table: {
                  widths: ["*", "auto"],
                  body: [
                    ...totals.map(([label, value]) => [label, right(value)]),
                    [
                      { text: invoice ? "До сплати" : "Вартість", bold: true, fillColor: "#f7f1e1", margin: [0, 8, 0, 6] },
                      { ...right(`${money(due)} грн`), bold: true, color: GOLD, fontSize: 15, fillColor: "#f7f1e1", margin: [0, 3, 0, 4] },
                    ],
                  ],
                },
                layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingLeft: () => 10, paddingRight: () => 10 },
              },
            ],
          },
          { text: [`${invoice ? "До сплати" : "Загальна вартість"}: `, { text: hryvniasInWords(due), bold: true }], margin: [0, 12, 0, 4] },
          { text: invoice ? `Призначення платежу: ${blank(d.note)}` : `Зауваження Замовника: ${blank(d.note, 50)}` },
          { columns: [sign(us), invoice ? { text: "" } : sign(them)], columnGap: 40, margin: [0, 20, 0, 0] },
        ],
      },
    ],
    defaultStyle: { fontSize: 10, color: "#1b1b19", lineHeight: 1.15 },
  };
}
