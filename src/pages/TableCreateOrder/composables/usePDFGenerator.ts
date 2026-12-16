// src/composables/usePDFGenerator.js
import { ref, computed, reactive } from "vue";
import { downloadPdf } from "@/utils/pdf";
import { dateLocale, tr } from "@/i18n";
import { isFilledRow } from "./useCalcTotalPrice";
import type { Ref } from "vue";
import type { OrderFormWork } from "@/stores/Orders";
import type { CreateOrderDataTable } from "./useOrderManagement";

// Строка работ для PDF: заголовок группы ("На стелі"/"На плиті") или работа с parentTitle
type PdfWorkRow = OrderFormWork & { header?: string; label?: string };
// Ячейка таблицы pdfmake: текст/число или объект с colSpan (пустой {} — занятая colSpan ячейка)
type PdfCell = string | number | { text?: string; colSpan?: number; bold?: boolean; alignment?: string };

export function usePDFGenerator(
  dataTable: CreateOrderDataTable,
  totalPrice: Ref<number>,
  prepayment: Ref<number>,
  sale: Ref<number>,
  finalPrice: Ref<number>,
  orderNumber: Ref<string | undefined>
) {
  const generatePDF = () => {
    // До первого сохранения номера ещё нет
    const title = orderNumber.value ? tr("Заказ {0}", [orderNumber.value.toUpperCase()]) : tr("Новый заказ");
    const nameOf = (name?: string | null) => (name && name !== "Выбрать" ? name : tr("Не указано"));
    const money = (value: number) => `${(Number(value) || 0).toLocaleString(dateLocale)} ${tr("грн")}`;
    const rowsMaterials = ref<PdfWorkRow[]>([
      { id: crypto.randomUUID(), header: "На стелі", label: tr("На стеле") },
      { id: crypto.randomUUID(), header: "На плиті", label: tr("На плите") },
      ...dataTable.rowsWorks.filter(isFilledRow),
    ]);

    const sortedRows = computed(() => {
      const headers = rowsMaterials.value.filter((row) => row.header);
      const result = reactive<PdfWorkRow[]>([]);
      headers.forEach((header) => {
        result.push(header);

        const relatedRows = rowsMaterials.value.filter(
          (row) => row.parentTitle === header.header
        );
        result.push(...relatedRows);
      });
      return result;
    });

    const docDefinition = {
      content: [
        {
          stack: [
            {
              text: tr("Запорожье"),
              alignment: "left",
              fontSize: 10,
              margin: [0, 0, 0, 5],
            },
            {
              text: tr("ул. Космическая 63"),
              alignment: "left",
              fontSize: 10,
              margin: [0, 0, 0, 5],
            },
            { text: "+380(50) 852 05 94", alignment: "left", fontSize: 10 },
          ],
          width: "auto",
        },
        {
          text: title,
          style: "header",
          alignment: "center",
        },

        {
          text: dataTable.customer.name || tr("Без названия"),
          style: "header",
          alignment: "center",
        },

        {
          columns: [
            { text: tr("Заказчик"), style: "subheader", margin: [0, 0, 0, 5] },
          ],
        },
        {
          text: `${tr("Фамилия")}: ${dataTable.customer.second_name || tr("Не указано")}`,
          margin: [0, 0, 0, 5],
        },
        {
          text: `${tr("Имя")}: ${dataTable.customer.first_name || tr("Не указано")}`,
          margin: [0, 0, 0, 5],
        },
        {
          text: `${tr("Телефон")}: ${dataTable.customer.phone || tr("Не указано")}`,
          margin: [0, 0, 0, 5],
        },
        {
          text: `${tr("Адрес доставки")}: ${dataTable.customer.address || tr("Не указано")}`,
          margin: [0, 0, 0, 5],
        },
        {
          text: `${tr("Комментарий")}: ${dataTable.customer.comment || tr("Нет")}`,
          margin: [0, 0, 0, 5],
        },

        { text: tr("Умерший"), style: "subheader" },
        {
          table: {
            headerRows: 1,
            widths: ["*", "*", "*", "*", "*", "*"],
            body: [
              [
                tr("Номер"),
                tr("Имя"),
                tr("Фамилия"),
                tr("Отчество"),
                tr("Дата рождения"),
                tr("Дата смерти"),
              ],
              ...dataTable.rowsDead.map((row, index) => [
                index + 1,
                row.deadName,
                row.deadSecondName,
                row.deadSurName,
                row.deadDateBirth,
                row.deadDateDeath,
              ]),
            ],
          },
          layout: "grid",
        },

        { text: tr("Материалы"), style: "subheader" },
        {
          table: {
            headerRows: 1,
            widths: ["auto", "*", "auto", "auto"],
            body: [
              [tr("Номер"), tr("Название"), tr("Количество"), tr("Цена (шт)")],
              ...dataTable.rowsMaterials.filter(isFilledRow).map((row, index) => [
                index + 1,
                nameOf(row.name),
                row.quantity || "0",
                row.price || "0",
              ]),
            ],
          },
          layout: "grid",
        },

        { text: tr("Услуги"), style: "subheader" },
        {
          table: {
            headerRows: 1,
            widths: ["auto", "*", "auto"],
            body: [
              [tr("Номер"), tr("Название"), tr("Цена")],
              ...dataTable.rowsServices.filter(isFilledRow).map((row, index) => [
                index + 1,
                nameOf(row.name),
                row.price || "0",
              ]),
            ],
          },
          layout: "grid",
        },

        { text: tr("Виды работ"), style: "subheader" },
        {
          table: {
            headerRows: 1,
            widths: ["auto", "*", "auto"],
            body: [
              [tr("Номер"), tr("Название"), tr("Цена")],
              ...sortedRows.value.flatMap<PdfCell[]>((row, index, array) => {
                if (row.header) {
                  return [
                    [
                      {
                        text: row.label,
                        colSpan: 3,
                        bold: true,
                        alignment: "left",
                      },
                      {},
                      {},
                    ],
                  ];
                } 
                  const rowIndex = array
                    .slice(0, index)
                    .filter((item) => !item.header).length;
                  return [
                    [rowIndex + 1, nameOf(row.name), row.price || "0"],
                  ];
                
              }),
            ],
          },
          layout: "grid",
        },

        { text: tr("Финансовая информация"), style: "subheader" },
        {
          table: {
            headerRows: 0,
            widths: ["*", "*"],
            body: [
              [
                { text: tr("Общая сумма"), alignment: "left" },
                {
                  text: money(totalPrice.value),
                  alignment: "right",
                },
              ],
              [
                { text: tr("Скидка"), alignment: "left" },
                {
                  text: `-${money(sale.value)}`,
                  alignment: "right",
                },
              ],
              [
                { text: tr("Предоплата"), alignment: "left" },
                {
                  text: money(prepayment.value),
                  alignment: "right",
                },
              ],
              [
                {
                  text: tr("Итоговая сумма"),
                  alignment: "left",
                  bold: true,
                  fontSize: 12,
                },
                {
                  text: money(finalPrice.value),
                  alignment: "right",
                  bold: true,
                  fontSize: 14,
                },
              ],
            ],
          },
          layout: "noBorders",
        },
      ],

      styles: {
        header: {
          fontSize: 16,
          bold: true,
          margin: [0, 0, 0, 20],
        },
        subheader: {
          fontSize: 12,
          bold: true,
          margin: [0, 15, 0, 10],
        },
      },
      defaultStyle: {
        fontSize: 10,
      },
    };

    downloadPdf(docDefinition, `${orderNumber.value?.toUpperCase() ?? title}.pdf`);
  };

  return { generatePDF };
}
