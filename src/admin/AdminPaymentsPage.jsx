import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";

import { ApiError, apiFetch } from "../shared/api.js";
import { useAuth } from "../shared/auth/AuthContext.jsx";
import LiveStatus from "../shared/components/LiveStatus.jsx";
import {
  canAcknowledge, canRefund, needsAttention, paymentLabel, refundRequested, PAYMENT_LABELS,
} from "../shared/payments/adminPaymentState.js";
import { useLiveOrders } from "../shared/realtime/useLiveOrders.js";
import AdminNav from "./AdminNav.jsx";

const FRIENDLY = {
  PAYMENT_NOT_REFUNDABLE: "This payment is not waiting for a refund (it may have changed). The list was refreshed.",
  PAYMENTS_NOT_CONFIGURED: "Online payment is not set up on the server.",
  PAYMENT_PROVIDER_ERROR: "Razorpay could not process the refund. Please try again in a moment.",
};

function errorText(e) {
  const code = e instanceof ApiError && e.detail && typeof e.detail === "object" ? e.detail.code : null;
  return FRIENDLY[code] ?? e.message;
}

const money = (p) => `₹${p.amount}`;
const when = (iso) => new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

function PaymentCard({ payment, busy, onAcknowledge, onRefund }) {
  const [confirming, setConfirming] = useState(false);

  return (
    <article className={`paycard${needsAttention(payment) ? " paycard--attention" : ""}`}>
      <header className="paycard__head">
        <strong>Order #{payment.order_id}</strong>
        <span className={`paycard__status paycard__status--${payment.status.toLowerCase()}`}>
          {paymentLabel(payment.status)}
        </span>
      </header>
      <p className="paycard__amount">{money(payment)}</p>
      <p className="hint">
        Started {when(payment.created_at)}
        {payment.razorpay_payment_id && <> · Razorpay ref {payment.razorpay_payment_id}</>}
      </p>
      {payment.acknowledged_at && <p className="hint">Seen by admin · {when(payment.acknowledged_at)}</p>}
      {refundRequested(payment) && (
        <p className="hint">Refund requested. Waiting for Razorpay to confirm the money is back.</p>
      )}

      {confirming ? (
        <div className="paycard__panel">
          <p>Give {money(payment)} back to the customer? A refund cannot be undone.</p>
          <div className="paycard__btns">
            <button
              type="button" className="btn btn--primary btn--small" disabled={busy}
              onClick={async () => {
                await onRefund(payment);
                setConfirming(false);
              }}
            >
              {busy ? "Asking Razorpay…" : "Yes, refund"}
            </button>
            <button type="button" className="btn btn--ghost btn--small" disabled={busy} onClick={() => setConfirming(false)}>
              Back
            </button>
          </div>
        </div>
      ) : (
        <div className="paycard__btns">
          {canAcknowledge(payment) && (
            <button type="button" className="btn btn--ghost btn--small" disabled={busy} onClick={() => onAcknowledge(payment)}>
              I have seen this
            </button>
          )}
          {canRefund(payment) && (
            <button type="button" className="btn btn--primary btn--small" disabled={busy} onClick={() => setConfirming(true)}>
              Refund
            </button>
          )}
        </div>
      )}
    </article>
  );
}

// Admin: payment history with acknowledge and refund. Reloads when opened, when the filter
// changes, after each action, and whenever a live event arrives (payment.updated).
export default function AdminPaymentsPage() {
  const { user, loading } = useAuth();
  const isAdmin = user?.role === "admin";

  const [payments, setPayments] = useState([]);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [ready, setReady] = useState(false);
  const [busyId, setBusyId] = useState(null);

  // A slow answer to an older request must not overwrite a fresher list.
  const latest = useRef(0);

  const load = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const filterQuery =
        filter === "unacknowledged" ? "&acknowledged=false" : filter ? `&status=${filter}` : "";
      const data = await apiFetch(`/admin/payments?limit=100${filterQuery}`);
      if (mine !== latest.current) return;
      setPayments(data);
      setError("");
    } catch (e) {
      if (mine === latest.current) setError(errorText(e));
    } finally {
      if (mine === latest.current) setReady(true);
    }
  }, [filter]);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  const live = useLiveOrders(load, isAdmin);

  if (loading) return <section className="section"><div className="container">Loading…</div></section>;
  if (!isAdmin) return <Navigate to="/" replace />;

  const run = async (payment, action, doneText) => {
    setBusyId(payment.id);
    setError("");
    setNotice("");
    try {
      await apiFetch(`/admin/payments/${payment.id}/${action}`, { method: "POST" });
      setNotice(doneText);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusyId(null);
      await load(); // show what the server now says, even after an error
    }
  };

  const acknowledge = (p) => run(p, "acknowledge", `Payment for order #${p.order_id} marked as seen.`);
  const refund = (p) =>
    run(p, "refund", `Refund requested for order #${p.order_id}. It shows as Refunded once Razorpay confirms.`);

  return (
    <section className="section">
      <div className="container">
        <AdminNav />
        <h1>Payments</h1>

        <div className="adminfilter">
          <label>
            Show{" "}
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">All payments</option>
              <option value="unacknowledged">Not yet seen</option>
              {Object.entries(PAYMENT_LABELS).map(([status, label]) => (
                <option key={status} value={status}>{label}</option>
              ))}
            </select>
          </label>
          <LiveStatus live={live} onRefresh={load} />
        </div>

        {notice && <p className="hint" role="status">{notice}</p>}
        {error && <p className="signin__error" role="alert">{error}</p>}
        {!ready && <p>Loading…</p>}
        {ready && payments.length === 0 && <p className="hint">No payments to show.</p>}

        <div className="ordergrid">
          {payments.map((p) => (
            <PaymentCard
              key={p.id}
              payment={p}
              busy={busyId === p.id}
              onAcknowledge={acknowledge}
              onRefund={refund}
            />
          ))}
        </div>
        {payments.length === 100 && <p className="hint">Showing the newest 100 payments.</p>}
      </div>
    </section>
  );
}
