// pdfmake (~2 МБ со шрифтами) грузится только при нажатии «PDF», а не при открытии приложения.
export async function downloadPdf(docDefinition: object, fileName: string) {
  const { default: pdfMake } = await import("pdfmake/build/pdfmake");
  const { default: fonts } = await import("pdfmake/build/vfs_fonts");
  pdfMake.addVirtualFileSystem?.(fonts);
  pdfMake.createPdf(docDefinition).download(fileName);
}
