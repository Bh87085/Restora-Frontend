import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";

import { ApiError, apiFetch } from "../shared/api.js";
import { useAuth } from "../shared/auth/AuthContext.jsx";
import LiveStatus from "../shared/components/LiveStatus.jsx";
import StaffOrderCard from "../shared/components/StaffOrderCard.jsx";
import { adminStatusLabel } from "../shared/orderStatus.js";
import { useLiveOrders } from "../shared/realtime/useLiveOrders.js";
import AdminNav from "./AdminNav.jsx";
import OrderTimeline from "./OrderTimeline.jsx";

const STATUSES = [
  "PLACED", "ACCEPTED_BY_WAITER", "SENT_TO_KITCHEN", "ACCEPTED_BY_KITCHEN",
  "IN_PROGRESS", "READY", "SERVED", "COMPLETED", "CANCELLED",
];
// Only these can no longer be cancelled.
const FINISHED = ["COMPLETED", "CANCELLED"];
// A waiter is handling the order in these stages, so it can be handed to another waiter.
// (The server checks both rules too; these lists only decide which buttons to show.)
const WAITER_STAGES = ["ACCEPTED_BY_WAITER", "SENT_TO_KITCHEN", "ACCEPTED_BY_KITCHEN", "IN_PROGRESS", "READY"];
const MIN_REASON = 3;

const FRIENDLY = {
  ORDER_WRONG_STATUS: "This order has already moved on. The list was refreshed.",
  SAME_WAITER: "That waiter already has this order.",
  NOT_A_WAITER: "Choose an active waiter.",
};

function errorText(e) {
  const code = e instanceof ApiError && e.detail && typeof e.detail === "object" ? e.detail.code : null;
  return FRIENDLY[code] ?? e.message;
}

// One order with the admin's two actions. The small forms open under the card, so a reason
// can be typed (cancel) or a waiter picked (reassign) before anything is sent.
function AdminOrderCard({ order, waiters, busy, onCancel, onReassign }) {
  const [mode, setMode] = useState(null); // null | "cancel" | "reassign" | "history"
  const [reason, setReason] = useState("");
  const [waiterId, setWaiterId] = useState("");

  const canCancel = !FINISHED.includes(order.status);
  const canReassign = WAITER_STAGES.includes(order.status) && order.waiter_id != null;
  const otherWaiters = waiters.filter((w) => w.id !== order.waiter_id);
  const waiter = waiters.find((w) => w.id === order.waiter_id);

  const close = () => {
    setMode(null);
    setReason("");
    setWaiterId("");
  };

  const note =
    `${order.customer.full_name || order.customer.email || "Customer"} · ` +
    (order.waiter_id == null ? "no waiter yet" : `waiter: ${waiter?.full_name ?? `#${order.waiter_id}`}`);

  const buttons = mode === null && (
    <>
      <button type="button" className="btn btn--ghost btn--small" disabled={busy} onClick={() => setMode("history")}>
        History
      </button>
      {canReassign && (
        <button type="button" className="btn btn--ghost btn--small" disabled={busy} onClick={() => setMode("reassign")}>
          Reassign
        </button>
      )}
      {canCancel && (
        <button type="button" className="btn btn--ghost btn--small" disabled={busy} onClick={() => setMode("cancel")}>
          Cancel order
        </button>
      )}
    </>
  );

  const panel = mode === "history" ? (
    <OrderTimeline orderId={order.id} onClose={close} />
  ) : mode === "cancel" ? (
    <form
      className="ordercard__panel"
      onSubmit={async (event) => {
        event.preventDefault();
        if (await onCancel(order, reason.trim())) close();
      }}
    >
      <label>
        Why is this order being cancelled?
        <textarea
          required rows={2} maxLength={500} autoFocus value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </label>
      <p className="hint">The reason is saved with your name. The customer sees the order as cancelled.</p>
      <div className="ordercard__panelbtns">
        <button type="submit" className="btn btn--primary btn--small" disabled={busy || reason.trim().length < MIN_REASON}>
          {busy ? "Cancelling…" : "Confirm cancel"}
        </button>
        <button type="button" className="btn btn--ghost btn--small" disabled={busy} onClick={close}>
          Keep order
        </button>
      </div>
    </form>
  ) : mode === "reassign" ? (
    <form
      className="ordercard__panel"
      onSubmit={async (event) => {
        event.preventDefault();
        if (await onReassign(order, Number(waiterId))) close();
      }}
    >
      <label>
        Give this order to
        <select required value={waiterId} onChange={(e) => setWaiterId(e.target.value)}>
          <option value="">Choose a waiter…</option>
          {otherWaiters.map((w) => (
            <option key={w.id} value={w.id}>{w.full_name} ({w.staff_id})</option>
          ))}
        </select>
      </label>
      {otherWaiters.length === 0 && <p className="hint">There is no other active waiter.</p>}
      <div className="ordercard__panelbtns">
        <button type="submit" className="btn btn--primary btn--small" disabled={busy || !waiterId}>
          {busy ? "Saving…" : "Reassign"}
        </button>
        <button type="button" className="btn btn--ghost btn--small" disabled={busy} onClick={close}>
          Back
        </button>
      </div>
    </form>
  ) : null;

  return (
    <StaffOrderCard order={order} statusText={adminStatusLabel(order.status)} note={note} panel={panel}>
      {buttons}
    </StaffOrderCard>
  );
}

// Admin: every order, with cancel and reassign. Loads when opened, when the filter changes,
// after each action, and whenever a live event arrives.
export default function AdminOrdersPage() {
  const { user, loading } = useAuth();
  const isAdmin = user?.role === "admin";

  const [orders, setOrders] = useState([]);
  const [waiters, setWaiters] = useState([]);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [ready, setReady] = useState(false);
  const [busyId, setBusyId] = useState(null);

  // An answer that arrives after a newer request was sent is ignored (a slow reply must not
  // overwrite a fresher list).
  const latest = useRef(0);

  const load = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const query = `?limit=100${filter ? `&status=${filter}` : ""}`;
      const data = await apiFetch(`/admin/orders${query}`);
      if (mine !== latest.current) return;
      setOrders(data);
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

  // The waiters, for the names on the cards and for the reassign choice.
  useEffect(() => {
    if (!isAdmin) return;
    apiFetch("/admin/staff")
      .then((staff) => setWaiters(staff.filter((s) => s.role === "waiter" && s.is_active)))
      .catch((e) => setError(errorText(e)));
  }, [isAdmin]);

  const live = useLiveOrders(load, isAdmin);

  if (loading) return <section className="section"><div className="container">Loading…</div></section>;
  if (!isAdmin) return <Navigate to="/" replace />;

  // Sends one admin action. Returns true on success. The list is reloaded either way, so the
  // screen shows what the server now says.
  const run = async (order, path, body, doneText) => {
    setBusyId(order.id);
    setError("");
    setNotice("");
    try {
      await apiFetch(`/admin/orders/${order.id}/${path}`, { method: "POST", body });
      setNotice(doneText);
      return true;
    } catch (e) {
      setError(errorText(e));
      return false;
    } finally {
      setBusyId(null);
      await load();
    }
  };

  const cancel = (order, reason) => run(order, "cancel", { reason }, `Order #${order.id} was cancelled.`);

  const reassign = (order, waiterId) => {
    const name = waiters.find((w) => w.id === waiterId)?.full_name ?? `#${waiterId}`;
    return run(order, "reassign", { waiter_id: waiterId }, `Order #${order.id} now belongs to ${name}.`);
  };

  return (
    <section className="section">
      <div className="container">
        <AdminNav />
        <h1>Orders</h1>

        <div className="adminfilter">
          <label>
            Show{" "}
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">All orders</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{adminStatusLabel(s)}</option>
              ))}
            </select>
          </label>
          <LiveStatus live={live} onRefresh={load} />
        </div>

        {notice && <p className="hint" role="status">{notice}</p>}
        {error && <p className="signin__error" role="alert">{error}</p>}
        {!ready && <p>Loading…</p>}
        {ready && orders.length === 0 && <p className="hint">No orders to show.</p>}

        <div className="ordergrid">
          {orders.map((order) => (
            <AdminOrderCard
              key={order.id}
              order={order}
              waiters={waiters}
              busy={busyId === order.id}
              onCancel={cancel}
              onReassign={reassign}
            />
          ))}
        </div>
        {orders.length === 100 && <p className="hint">Showing the newest 100 orders.</p>}
      </div>
    </section>
  );
}
