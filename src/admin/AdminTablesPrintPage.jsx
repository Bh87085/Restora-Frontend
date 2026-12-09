import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";

import { apiFetch } from "../shared/api.js";
import { useAuth } from "../shared/auth/AuthContext.jsx";
import { siteIsLocal, siteUrl, tableUrl } from "../shared/table/tableUrl.js";

// One sheet with a QR code for every active table, ready to print and stick on the tables.
// The print styles (see styles.css) hide the site header and footer and keep each card whole.
export default function AdminTablesPrintPage() {
  const { user, loading } = useAuth();
  const [tables, setTables] = useState(null);
  const [error, setError] = useState("");

  const isAdmin = user?.role === "admin";
  // A QR made from "localhost" would be printed once and never work on a customer's phone.
  const blocked = siteIsLocal();

  useEffect(() => {
    if (!isAdmin) return;
    apiFetch("/admin/tables")
      .then((all) => setTables(all.filter((t) => t.is_active)))
      .catch((e) => setError(e.message));
  }, [isAdmin]);

  if (loading) return <section className="section"><div className="container">Loading…</div></section>;
  if (!isAdmin) return <Navigate to="/" replace />;

  return (
    <section className={`section printpage${blocked ? " printpage--blocked" : ""}`}>
      <div className="container">
        <div className="noprint">
          <Link to="/admin/tables" className="hint">← Back to tables</Link>
          <h1>Print QR codes</h1>
          <p className="section__lead">
            One card per active table. Print at 100% size (not "fit to page"), then cut out the
            cards and stick one on each table. Each QR is 6 cm wide.
          </p>

          {blocked && (
            <div className="card notice notice--bad" role="alert">
              <h3>Printing is switched off</h3>
              <p>
                These QR codes point to <code>{siteUrl()}</code>, which only works on this
                computer. Deploy the site and set <code>VITE_PUBLIC_SITE_URL</code> to its final
                address first. If the address changes after printing, every sticker stops working.
              </p>
            </div>
          )}

          {error && <p className="signin__error" role="alert">{error}</p>}
          {tables && tables.length === 0 && <p>There are no active tables to print.</p>}

          <button
            type="button"
            className="btn btn--primary"
            disabled={blocked || !tables || tables.length === 0}
            onClick={() => window.print()}
          >
            Print {tables ? `${tables.length} QR code${tables.length === 1 ? "" : "s"}` : ""}
          </button>
        </div>

        {/* Shown only on paper when blocked, in place of the QR codes. */}
        <p className="printpage__blocked-msg">
          Do not use this sheet: the QR codes point to a local address that does not work on
          customers' phones.
        </p>

        <div className="qrgrid">
          {(tables ?? []).map((table) => (
            <div key={table.id} className="qrcard">
              <QRCodeSVG value={tableUrl(table.code)} size={200} level="Q" marginSize={2} />
              <div className="qrcard__number">Table {table.number}</div>
              <div className="qrcard__hint">Scan to see the menu and order</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
