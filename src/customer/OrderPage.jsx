import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { ApiError, apiFetch } from "../shared/api.js";
import { useAuth } from "../shared/auth/AuthContext.jsx";
import LiveStatus from "../shared/components/LiveStatus.jsx";
import BillPanel from "./BillPanel.jsx";
import { formatTime, statusLabel } from "../shared/orderStatus.js";
import { useLiveOrders } from "../shared/realtime/useLiveOrders.js";

export default function OrderPage() {
  const { id } = useParams();
  const { user, loading } = useAuth();
  const [order, setOrder] = useState(null);
  const [payment, setPayment] = useState(null); // the newest payment of this order, or null
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  // Which order this page shows right now. An answer for an order we already left is ignored.
  const shownId = useRef(id);

  const load = useCallback(async () => {
    const asked = id;
    try {
      const data = await apiFetch(`/orders/${encodeURIComponent(asked)}`);
      if (shownId.current !== asked) return;
      setOrder(data);
      setError("");
      // The payment is read separately: if it fails, the order still shows.
      try {
        const pay = await apiFetch(`/orders/${encodeURIComponent(asked)}/payment`);
        if (shownId.current === asked) setPayment(pay);
      } catch {
        // keep what we had
      }
    } catch (e) {
      if (shownId.current !== asked) return;
      // Someone else's order and a missing one look the same (404) on purpose.
      if (e instanceof ApiError && (e.status === 404 || e.status === 422)) setNotFound(true);
      else setError(e.message);
    }
  }, [id]);

  useEffect(() => {
    shownId.current = id;
    if (!user) return;
    setOrder(null);
    setPayment(null);
    setNotFound(false);
    load();
  }, [id, user, load]);

  // Reload when the server says THIS order changed (or after a reconnect, when we may have
  // missed something). Events about the customer's other orders are not our business here.
  const live = useLiveOrders((event) => {
    if (event.type === "resync" || String(event.order_id) === String(id)) load();
  }, Boolean(user));

  if (loading) return null;

  return (
    <section className="section">
      <div className="container cart">
        {!user && <p>Please sign in to see your order. <Link to="/menu">Back to the menu</Link></p>}
        {user && notFound && (
          <>
            <h1>Order not found</h1>
            <p><Link to="/orders">See your orders</Link></p>
          </>
        )}
        {user && error && <p className="signin__error" role="alert">{error}</p>}
        {user && !order && !notFound && !error && <p>Loading your order…</p>}

        {order && (
          <>
            <h1>Order #{order.id}</h1>
            <p className="section__lead">
              Table {order.table_number} · placed {formatTime(order.created_at)}
            </p>
            <p>
              <span className={`badge${order.status === "CANCELLED" ? " badge--soldout" : " badge--warn"}`}>
                {statusLabel(order.status)}
              </span>
            </p>

            <ul className="cart__lines">
              {order.items.map((item) => (
                <li key={item.menu_item_id} className="cart__line cart__line--order">
                  <div className="cart__what">
                    <strong>{item.name}</strong>
                    <span className="hint">₹{item.unit_price} × {item.quantity}</span>
                  </div>
                  <span className="cart__linetotal">₹{item.line_total}</span>
                </li>
              ))}
            </ul>
            <div className="cart__total">
              <span>Total</span>
              <strong>₹{order.total}</strong>
            </div>

            <BillPanel order={order} payment={payment} onRefresh={load} />

            <LiveStatus live={live} onRefresh={load} />
            <p>
              <Link to="/orders" className="btn btn--ghost btn--small">All my orders</Link>{" "}
              <Link to="/menu" className="btn btn--ghost btn--small">Back to the menu</Link>
            </p>
          </>
        )}
      </div>
    </section>
  );
}
