import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";

import { ApiError, apiFetch } from "../shared/api.js";
import { useTable } from "../shared/table/TableContext.jsx";

// The page a table's QR code opens: /t/<code>.
// It asks the backend which table the code belongs to, remembers it, and shows the menu.
export default function TableScanPage() {
  const { code } = useParams();
  const { setTable } = useTable();
  // "checking" -> "ok" | "invalid" (the code is wrong) | "error" (we could not ask)
  const [status, setStatus] = useState("checking");

  const lookup = useCallback(
    async (isCancelled) => {
      setStatus("checking");
      try {
        const data = await apiFetch(`/tables/by-code/${encodeURIComponent(code)}`);
        if (isCancelled()) return;
        setTable({ code, number: data.number });
        setStatus("ok");
      } catch (e) {
        if (isCancelled()) return;
        // 404 means this QR is not valid. Anything else (network down, server error) is
        // not the customer's fault and may work if they try again.
        setStatus(e instanceof ApiError && e.status === 404 ? "invalid" : "error");
      }
    },
    [code, setTable],
  );

  useEffect(() => {
    let cancelled = false;
    lookup(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [lookup]);

  // Success: the menu opens, with the "You're at Table N" banner. `replace` so the Back
  // button does not return to this loading page.
  if (status === "ok") return <Navigate to="/menu" replace />;

  return (
    <section className="section">
      <div className="container scan">
        {status === "checking" && <h1>Finding your table…</h1>}

        {status === "invalid" && (
          <>
            <h1>This QR code is not valid</h1>
            <p className="section__lead">Please ask a staff member for help.</p>
            <Link to="/menu" className="btn btn--ghost">Browse the menu</Link>
          </>
        )}

        {status === "error" && (
          <>
            <h1>We could not check your table</h1>
            <p className="section__lead">
              Please check your connection and try again.
            </p>
            <button type="button" className="btn btn--primary" onClick={() => lookup(() => false)}>
              Try again
            </button>
          </>
        )}
      </div>
    </section>
  );
}
