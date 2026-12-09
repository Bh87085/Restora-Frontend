import { useTable } from "../table/TableContext.jsx";

// "You're at Table 5", shown when the customer arrived by scanning a table's QR code.
export default function TableBanner() {
  const { table } = useTable();
  if (!table) return null;

  return (
    <div className="tablebanner" role="status">
      <strong>You're at Table {table.number}</strong>
      <span>Not your table? Scan the QR code on your table.</span>
    </div>
  );
}
