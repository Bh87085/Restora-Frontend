import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { apiFetch } from "../shared/api.js";
import { useAuth } from "../shared/auth/AuthContext.jsx";
import LiveStatus from "../shared/components/LiveStatus.jsx";
import { formatTime, statusLabel } from "../shared/orderStatus.js";
import { useLiveOrders } from "../shared/realtime/useLiveOrders.js";

export default function MyOrdersPage() {
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setOrders(await apiFetch("/orders/mine"));
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  // Any change to one of my orders reloads the list.
  const live = useLiveOrders(load, Boolean(user));

  if (loading) return null;

  return (
    <section className="section">
      <div className="container cart">
        <h1>My orders</h1>
        {user && <LiveStatus live={live} onRefresh={load} />}
        {!user && <p>Please sign in to see your orders. <Link to="/menu">Back to the menu</Link></p>}
        {user && error && <p className="signin__error" role="alert">{error}</p>}
        {user && !orders && !error && <p>Loading…</p>}
        {orders && orders.length === 0 && (
          <p>You have no orders yet. <Link to="/menu">See the menu</Link></p>
        )}

        {orders && orders.length > 0 && (
          <ul className="cart__lines">
            {orders.map((order) => (
              <li key={order.id} className="cart__line cart__line--order">
                <div className="cart__what">
                  <Link to={`/orders/${order.id}`}><strong>Order #{order.id}</strong></Link>
                  <span className="hint">
                    Table {order.table_number} · {formatTime(order.created_at)} ·{" "}
                    {order.items.reduce((n, i) => n + i.quantity, 0)} items
                  </span>
                  <span className="badge badge--warn">{statusLabel(order.status)}</span>
                </div>
                <span className="cart__linetotal">₹{order.total}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
