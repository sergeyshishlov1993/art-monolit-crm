/* eslint-disable @typescript-eslint/no-explicit-any -- колонки общие для строк любого типа, как было у QTableColumn */

// Колонка AppTable. field — ключ строки или функция; format — как показывать значение.
export interface TableColumn {
  name: string;
  label: string;
  field?: string | ((row: any) => any);
  format?: (value: any, row: any) => string;
  align?: "left" | "center" | "right";
  sortable?: boolean;
  required?: boolean;
  /** классы ячеек колонки */
  classes?: string;
  headerClasses?: string;
  style?: string;
}
