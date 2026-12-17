import { useCallback, useEffect, useState } from "react";

import { ApiError, apiFetch } from "../shared/api.js";
import LiveStatus from "../shared/components/LiveStatus.jsx";
import StaffOrderCard from "../shared/components/StaffOrderCard.jsx";
import { useLiveOrders } from "../shared/realtime/useLiveOrders.js";

// The kitchen's queue, in the order the work happens. Each group has its one button.
const GROUPS = [
  { status: "SENT_TO_KITCHEN", title: "New", empty: "No new orders.", action: { path: "accept", label: "Acknowledge" } },
  { status: "ACCEPTED_BY_KITCHEN", title: "Accepted", empty: "Nothing waiting to be started.", action: { path: "start", label: "Start cooking" } },
  { status: "IN_PROGRESS", title: "Cooking", empty: "Nothing on the stove.", action: { path: "ready", label: "Mark ready" } },
];

// Kitchen: acknowledge an order, start cooking, and mark it ready.
// The list loads when the page opens and after every button press. A live event (an order
// sent to the kitchen, or moved on) makes it load again, so no timer is needed.
export default function KitchenOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      setOrders(await apiFetch("/kitchen/orders"));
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

  // Runs one action and always reloads, so the screen shows what the server now says.
  const act = async (order, path) => {
    setBusyId(order.id);
    setError("");
    try {
      await apiFetch(`/kitchen/orders/${order.id}/${path}`, { method: "POST" });
    } catch (e) {
      const code = e instanceof ApiError && e.detail && typeof e.detail === "object" ? e.detail.code : null;
      setError(
        code === "ORDER_WRONG_STATUS"
          ? "This order has already moved on. The list was refreshed."
          : e.message,
      );
    } finally {
      setBusyId(null);
      await load();
    }
  };

  return (
    <div>
      <h1>Kitchen</h1>
      <LiveStatus live={live} onRefresh={load} />

      {error && <p className="signin__error" role="alert">{error}</p>}
      {!ready && <p>Loading…</p>}

      {ready &&
        GROUPS.map((group) => {
          const inGroup = orders.filter((order) => order.status === group.status);
          return (
            <div key={group.status}>
              <h2>{group.title} ({inGroup.length})</h2>
              {inGroup.length === 0 && <p className="hint">{group.empty}</p>}
              <div className="ordergrid">
                {inGroup.map((order) => (
                  <StaffOrderCard key={order.id} order={order} statusText={group.title}>
                    <button
                      type="button"
                      className="btn btn--primary btn--small"
                      disabled={busyId === order.id}
                      onClick={() => act(order, group.action.path)}
                    >
                      {group.action.label}
                    </button>
                  </StaffOrderCard>
                ))}
              </div>
            </div>
          );
        })}
    </div>
  );
}
