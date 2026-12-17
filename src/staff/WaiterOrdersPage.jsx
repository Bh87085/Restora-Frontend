import { useCallback, useEffect, useState } from "react";

import { ApiError, apiFetch } from "../shared/api.js";
import LiveStatus from "../shared/components/LiveStatus.jsx";
import StaffOrderCard from "../shared/components/StaffOrderCard.jsx";
import { useLiveOrders } from "../shared/realtime/useLiveOrders.js";

// What a waiter reads for each status (the customer's wording is different).
const STATUS_TEXT = {
  ACCEPTED_BY_WAITER: "Accepted, send it to the kitchen",
  SENT_TO_KITCHEN: "Waiting for the kitchen",
  ACCEPTED_BY_KITCHEN: "Kitchen has it",
  IN_PROGRESS: "Being cooked",
  READY: "Ready to serve",
};

// The one button that fits an order's stage (or none, while the kitchen has it).
const NEXT_ACTION = {
  ACCEPTED_BY_WAITER: { path: "send-to-kitchen", label: "Send to kitchen" },
  READY: { path: "served", label: "Mark served" },
};

// Waiter: take new orders from the shared pool, then follow them to the table.
// The lists load when the page opens and after every button press. A live event (a new
// order, or another waiter taking one) makes them load again, so no timer is needed.
export default function WaiterOrdersPage() {
  const [available, setAvailable] = useState([]);
  const [mine, setMine] = useState([]);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const [pool, own] = await Promise.all([
        apiFetch("/waiter/orders/available"),
        apiFetch("/waiter/orders/mine"),
      ]);
      setAvailable(pool);
      setMine(own);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const live = useLiveOrders(load);

  // Runs one action, explains a lost race in plain words, and always reloads the lists so
  // the screen shows what the server now says.
  const act = async (order, path, lostMessage) => {
    setBusyId(order.id);
    setError("");
    try {
      await apiFetch(`/waiter/orders/${order.id}/${path}`, { method: "POST" });
    } catch (e) {
      const code = e instanceof ApiError && e.detail && typeof e.detail === "object" ? e.detail.code : null;
      if (code === "ORDER_ALREADY_CLAIMED" || code === "ORDER_WRONG_STATUS") setError(lostMessage);
      else setError(e.message);
    } finally {
      setBusyId(null);
      await load();
    }
  };

  return (
    <div>
      <h1>Orders</h1>
      <LiveStatus live={live} onRefresh={load} />

      {error && <p className="signin__error" role="alert">{error}</p>}
      {!ready && <p>Loading…</p>}

      {ready && (
        <>
          <h2>New orders</h2>
          {available.length === 0 && <p className="hint">No new orders waiting.</p>}
          <div className="ordergrid">
            {available.map((order) => (
              <StaffOrderCard key={order.id} order={order} statusText="New">
                <button
                  type="button"
                  className="btn btn--primary btn--small"
                  disabled={busyId === order.id}
                  onClick={() => act(order, "claim", "Another waiter already took this order.")}
                >
                  Accept
                </button>
              </StaffOrderCard>
            ))}
          </div>

          <h2>My orders</h2>
          {mine.length === 0 && <p className="hint">You have no orders in progress.</p>}
          <div className="ordergrid">
            {mine.map((order) => {
              const next = NEXT_ACTION[order.status];
              return (
                <StaffOrderCard key={order.id} order={order} statusText={STATUS_TEXT[order.status] ?? order.status}>
                  {next && (
                    <button
                      type="button"
                      className="btn btn--primary btn--small"
                      disabled={busyId === order.id}
                      onClick={() => act(order, next.path, "This order has already moved on. The list was refreshed.")}
                    >
                      {next.label}
                    </button>
                  )}
                </StaffOrderCard>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
