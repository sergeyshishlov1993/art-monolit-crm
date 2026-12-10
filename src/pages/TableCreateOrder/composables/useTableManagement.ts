import { reactive } from "vue";
import { quantity } from "@/utils/money";

// Таблицы формы заказа; функции ниже работают со строками любой из них по id и имени поля
type TableName = "rowsDead" | "rowsMaterials" | "rowsServices" | "rowsWorks";
type TableRow = { id?: string; accountNumber?: number; [field: string]: unknown };

export function useTableManagement(
  dataTable: Record<TableName, TableRow[]>,
  calcTotalPrice: () => void,
  calcFinalPrice: () => void
) {
  function addItem(tableName: TableName, item: TableRow) {
    if (tableName === "rowsWorks") {
      dataTable.rowsWorks.push(item);
    } else if (tableName === "rowsDead") {
      // все поля обязательны: пустые не пропустит validationTable при сохранении
      dataTable.rowsDead.push(
        reactive({
          id: crypto.randomUUID(),
          accountNumber: dataTable.rowsDead.length + 1,
          deadName: "",
          deadSecondName: "",
          deadSurName: "",
          deadDateBirth: "",
          deadDateDeath: "",
        })
      );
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
    const existingRow = dataTable[table].find(
      (row) => row.id !== val.id && (table === "rowsMaterials"
        ? !!val.warehouseId && row.warehouseId === val.warehouseId
        : row.name === val.name)
    );

    if (existingRow) {
      existingRow.quantity = table === "rowsMaterials"
        ? quantity(existingRow.quantity as number | string | null) + quantity(val.quantity as number | string | null)
        : (Number(existingRow.quantity) || 0) + (Number(val.quantity) || 1);

      const placeholderIndex = dataTable[table].findIndex((el) => el.id === val.id);
      if (placeholderIndex !== -1) {
        dataTable[table].splice(placeholderIndex, 1);
      }
    } else {
      const idx = dataTable[table].findIndex((el) => el.id === val.id);
      if (idx !== -1) {
        dataTable[table][idx] = val;
      }
    }

    calcTotalPrice();
  }

  function createCell(table: TableName, val: TableRow[]) {
    dataTable[table] = val;
    calcTotalPrice();
    calcFinalPrice();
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
    calcFinalPrice();
  }


  function updateInput(table: TableName, id: string, row: TableRow, fieldName: string) {
    const tableData = dataTable[table];
    if (!tableData) return;

    const rowIndex = tableData.findIndex((el) => el.id === id);
    if (rowIndex === -1) return;

    tableData[rowIndex][fieldName] = row[fieldName];

    if (
        table === "rowsMaterials" ||
        table === "rowsServices" ||
        table === "rowsWorks"
    ) {
      calcTotalPrice();
    }
  }

  function saveState(tableName: TableName, data: TableRow[]) {
    dataTable[tableName] = data;
  }

  return {
    addItem,
    removeItem,
    updateInput,
    createCell,
    addSelectedValue,
    saveState,
  };
}
