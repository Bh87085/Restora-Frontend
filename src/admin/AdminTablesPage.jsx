import { useCallback, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";

import { apiFetch } from "../shared/api.js";
import { useAuth } from "../shared/auth/AuthContext.jsx";
import { siteIsLocal, siteUrl, tableUrl } from "../shared/table/tableUrl.js";
import AdminNav from "./AdminNav.jsx";

function AddTableForm({ onAdded }) {
  const [number, setNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      // 201 = a new table, 200 = a removed table with this number was brought back.
      onAdded(await apiFetch("/admin/tables", { method: "POST", body: { number: Number(number) } }));
      setNumber("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="catform" onSubmit={submit}>
      <input
        required type="number" min="1" max="9999" step="1" placeholder="Table number"
        aria-label="Table number" value={number} onChange={(e) => setNumber(e.target.value)}
      />
      <button type="submit" className="btn btn--primary btn--small" disabled={busy}>
        {busy ? "Adding…" : "Add table"}
      </button>
      {error && <p className="signin__error" role="alert">{error}</p>}
    </form>
  );
}

function TableRow({ table, busy, onToggle }) {
  const link = tableUrl(table.code);
  return (
    <div className={`admin__row tablerow${table.is_active ? "" : " admin__row--archived"}`}>
      {/* A removed table's sticker no longer works, so its QR is dimmed as a reminder. */}
      <div className={`tablerow__qr${table.is_active ? "" : " tablerow__qr--off"}`}>
        <QRCodeSVG value={link} size={88} level="M" marginSize={1} title={`QR code for table ${table.number}`} />
      </div>

      <div className="tablerow__info">
        <strong>Table {table.number}</strong>
        <span className="hint tablerow__link">{link}</span>
      </div>

      <span className="admin__status">
        {table.is_active ? <span className="badge">Active</span> : <span className="badge badge--soldout">Removed</span>}
      </span>

      <span className="admin__actions">
        {/* Opens the customer scan page, so you can try the whole flow without a phone. */}
        {table.is_active && (
          <Link to={`/t/${encodeURIComponent(table.code)}`} className="btn btn--ghost btn--small">
            Open
          </Link>
        )}
        <button type="button" className="btn btn--ghost btn--small" disabled={busy} onClick={() => onToggle(table)}>
          {table.is_active ? "Remove" : "Bring back"}
        </button>
      </span>
    </div>
  );
}

export default function AdminTablesPage() {
  const { user, loading } = useAuth();
  const [tables, setTables] = useState([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [ready, setReady] = useState(false);

  const isAdmin = user?.role === "admin";

  const load = useCallback(async () => {
    try {
      setTables(await apiFetch("/admin/tables"));
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  if (loading) return <section className="section"><div className="container">Loading…</div></section>;
  if (!isAdmin) return <Navigate to="/" replace />;

  // Put the row the server returned into the list (replace it, or add it), keep it sorted.
  const upsert = (row) =>
    setTables((all) =>
      (all.some((t) => t.id === row.id) ? all.map((t) => (t.id === row.id ? row : t)) : [...all, row]).sort(
        (a, b) => a.number - b.number,
      ),
    );

  const added = (row) => {
    // The server brings back a removed table (same code) when the number is added again.
    const wasRemoved = tables.some((t) => t.id === row.id);
    upsert(row);
    setNotice(
      wasRemoved
        ? `Table ${row.number} was brought back. Its old QR code works again.`
        : `Table ${row.number} added.`,
    );
  };

  const toggle = async (table) => {
    if (table.is_active) {
      const ok = window.confirm(
        `Remove Table ${table.number}?\n\n` +
          "Its QR code stops working until you bring the table back. " +
          "The same printed sticker works again at that point.",
      );
      if (!ok) return;
    }
    setBusyId(table.id);
    setError("");
    setNotice("");
    try {
      upsert(await apiFetch(`/admin/tables/${table.id}`, { method: "PATCH", body: { is_active: !table.is_active } }));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="section">
      <div className="container">
        <AdminNav />
        <h1>Manage tables</h1>
        <p className="section__lead">
          Each table has a permanent QR code. Print it once and stick it on the table. A customer
          who scans it sees which table they are at and the menu.
        </p>

        {siteIsLocal() && (
          <div className="card notice notice--bad" role="alert">
            <h3>Do not print these QR codes yet</h3>
            <p>
              They point to <code>{siteUrl()}</code>, which only works on this computer. Deploy the
              site, set <code>VITE_PUBLIC_SITE_URL</code> to its final address, and print then.
              If the address changes after printing, every sticker stops working.
            </p>
          </div>
        )}

        <div className="card">
          <h3>Add a table</h3>
          <AddTableForm onAdded={added} />
        </div>

        <p>
          <Link to="/admin/tables/print" className="btn btn--ghost btn--small">
            Print QR codes
          </Link>
        </p>

        {notice && <p className="hint" role="status">{notice}</p>}
        {error && <p className="signin__error" role="alert">{error}</p>}
        {!ready && <p>Loading…</p>}
        {ready && tables.length === 0 && <p>No tables yet. Add the first one above.</p>}

        <div className="admin__table">
          {tables.map((table) => (
            <TableRow key={table.id} table={table} busy={busyId === table.id} onToggle={toggle} />
          ))}
        </div>
      </div>
    </section>
  );
}
