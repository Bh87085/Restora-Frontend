import { createContext, useCallback, useContext, useState } from "react";

const TableContext = createContext(null);
const STORAGE_KEY = "restora_table";

// What we remember after a QR scan: { code, number }. The code is what the cart and the
// order will use. The backend always looks the code up again, so this copy is only a
// convenience for showing "Table 5": editing it cannot change where an order goes.
function readStored() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (value && typeof value.code === "string" && Number.isInteger(value.number)) return value;
  } catch {
    // Nothing stored, or the stored text is not valid: treat as "no table".
  }
  return null;
}

export function TableProvider({ children }) {
  const [table, setTableState] = useState(readStored);

  const setTable = useCallback((value) => {
    setTableState(value);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch {
      // Storage can be blocked (private mode). The table still works for this visit.
    }
  }, []);

  const clearTable = useCallback(() => {
    setTableState(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing to clear.
    }
  }, []);

  return (
    <TableContext.Provider value={{ table, setTable, clearTable }}>
      {children}
    </TableContext.Provider>
  );
}

export function useTable() {
  const context = useContext(TableContext);
  if (!context) throw new Error("useTable must be used inside <TableProvider>");
  return context;
}
