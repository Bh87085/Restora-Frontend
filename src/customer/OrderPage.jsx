import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { ApiError, apiFetch } from "../shared/api.js";
import { useAuth } from "../shared/auth/AuthContext.jsx";
import { formatTime, statusLabel } from "../shared/orderStatus.js";

// Until live updates exist (a later module), the page asks the server again now and then.
const REFRESH_MS = 20 * 1000;

export default function OrderPage() {
  const { id } = useParams();
  const { user, loading } = useAuth();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    setOrder(null);
    setNotFound(false);

    const load = async () => {
      try {
        const data = await apiFetch(`/orders/${encodeURIComponent(id)}`);
        if (!cancelled) {
          setOrder(data);
          setError("");
        }
      } catch (e) {
        if (cancelled) return;
        // Someone else's order and a missing one look the same (404) on purpose.
        if (e instanceof ApiError && (e.status === 404 || e.status === 422)) setNotFound(true);
        else setError(e.message);
      }
    };

    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [id, user]);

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

            <p className="hint">This page refreshes by itself every few seconds.</p>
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
