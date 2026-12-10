/// <reference types="vite/client" />
/// <reference types="unplugin-icons/types/vue" />

// В pdfmake нет типов: описано только то, что вызывает utils/pdf.ts
declare module "pdfmake/build/pdfmake" {
  const pdfMake: {
    addVirtualFileSystem?: (vfs: unknown) => void;
    createPdf(docDefinition: object): { download(fileName?: string): void };
  };
  export default pdfMake;
}
declare module "pdfmake/build/vfs_fonts" {
  const vfs: unknown;
  export default vfs;
}
