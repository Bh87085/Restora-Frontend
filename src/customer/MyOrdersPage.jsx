import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { apiFetch } from "../shared/api.js";
import { useAuth } from "../shared/auth/AuthContext.jsx";
import { formatTime, statusLabel } from "../shared/orderStatus.js";

export default function MyOrdersPage() {
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    apiFetch("/orders/mine")
      .then((data) => !cancelled && setOrders(data))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (loading) return null;

  return (
    <section className="section">
      <div className="container cart">
        <h1>My orders</h1>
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
