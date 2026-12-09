import { reactive } from "vue";

// Таблицы формы просчёта; функции ниже работают со строками любой из них по id и имени поля
type TableName = "rowsMaterials" | "rowsServices" | "rowsWorks";
type TableRow = { id?: string; accountNumber?: number; [field: string]: unknown };

export function useTableManagement(dataTable: Record<TableName, TableRow[]>, calcTotalPrice: () => void) {
  function addItem(tableName: TableName, item: TableRow) {
    if (tableName === "rowsWorks") {
      dataTable.rowsWorks.push(item);
    } else {
      dataTable[tableName].push(
        reactive({
          id: crypto.randomUUID(),
          accountNumber: dataTable[tableName].length + 1,
          name: "Выбрать",
          quantity: 1,
          price: 0,
        })
      );
    }
  }

  function addSelectedValue(val: TableRow, table: TableName) {
    const idx = dataTable[table].findIndex((el) => el.id === val.id);
    dataTable[table][idx] = val;
    calcTotalPrice();
  }

  function updateInput(table: TableName, id: string, row: TableRow, fieldName: string) {
    const idx = dataTable[table].findIndex((el) => el.id === id);
    if (idx === -1) return;
    dataTable[table][idx][fieldName] = row[fieldName];
    calcTotalPrice();
  }

  function createCell(table: TableName, val: TableRow[]) {
    dataTable[table] = val;
    calcTotalPrice();
  }

  function removeItem(table: TableName, id: string) {
    const idx = dataTable[table].findIndex((el) => el.id === id);
    if (idx !== -1) {
      dataTable[table].splice(idx, 1);
      dataTable[table].forEach((item, index) => {
        item.accountNumber = index + 1;
      });
    }
    calcTotalPrice();
  }

  return {
    addItem,
    addSelectedValue,
    updateInput,
    createCell,
    removeItem,
  };
}
