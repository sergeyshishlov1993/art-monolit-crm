import { downloadPdf } from "@/utils/pdf";
import { useMaterials } from "@/stores/Materials";
import type { MaterialTableRow } from "@/stores/Materials";
import { dateLocale, tr } from "@/i18n";

export function useMaterialsPDF() {
  const storeMaterials = useMaterials();

  function generatePDF(rows: MaterialTableRow[]) {
    const docDefinition = {
      content: [
        {
          text: tr("Заказ {0}", [storeMaterials.getCurrentDate()]),
          style: "header",
          alignment: "center",
        },
        {
          table: {
            headerRows: 1,
            widths: ["*", "*", "*", "*", "*", "*", "*"],
            body: [
              [
                tr("Номер"),
                tr("Название"),
                tr("Длина"),
                tr("Ширина"),
                tr("Толщина"),
                tr("Вес"),
                tr("Количество"),
              ],
              ...rows.map((row, index) => [
                index + 1,
                row.name,
                row.length,
                row.width,
                row.thickness,
                row.weight,
                row.quantity,
              ]),
            ],
          },
          layout: "grid",
        },
        {
          text: tr("Общий вес {0} кг", [storeMaterials
            .calculateTotalWeight(rows)
            .toLocaleString(dateLocale)]),
          style: "header",
          alignment: "right",
          margin: [0, 10, 0, 5],
        },
      ],
      styles: {
        header: { fontSize: 18, bold: true, margin: [0, 0, 0, 20] },
        subheader: { fontSize: 14, bold: true, margin: [0, 15, 0, 10] },
      },
      defaultStyle: { fontSize: 12 },
    };

    downloadPdf(docDefinition, tr("Заказ {0} .pdf", [storeMaterials.getCurrentDate()]));
  }

  return {
    generatePDF,
  };
}
