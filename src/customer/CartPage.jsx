import { useEffect, useMemo, useRef, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { Link, useNavigate } from "react-router-dom";

import { ApiError, apiFetch } from "../shared/api.js";
import { useAuth } from "../shared/auth/AuthContext.jsx";
import { useCart } from "../shared/cart/CartContext.jsx";
import { GOOGLE_CLIENT_ID } from "../shared/components/SignInButton.jsx";
import Stepper from "../shared/components/Stepper.jsx";
import TableBanner from "../shared/components/TableBanner.jsx";
import { useTable } from "../shared/table/TableContext.jsx";

// Who may place an order (the backend checks this too).
const ORDERING_ROLES = ["customer", "admin"];

export default function CartPage() {
  const { table } = useTable();
  const { user, loading: authLoading, signInWithGoogle } = useAuth();
  const { lines, total, add, decrease, remove, clear, applyMenu } = useCart();

  // Price changes found when the page opened, or in the server's last answer.
  const [notices, setNotices] = useState([]);
  // Dishes that cannot be ordered now: { [menu_item_id]: "soldout" | "gone" }.
  const [problems, setProblems] = useState({});
  const [menuChecked, setMenuChecked] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const [signInError, setSignInError] = useState("");
  const navigate = useNavigate();

  // The latest lines, readable from the effect below without re-running it on every change.
  const linesRef = useRef(lines);
  linesRef.current = lines;

  // 1. When the page opens, refetch the menu and compare it with what the cart shows.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const menu = await apiFetch("/menu");
        if (cancelled) return;
        const byId = {};
        for (const category of menu.categories) {
          for (const item of category.items) byId[item.id] = item;
        }
        const found = [];
        const nextProblems = {};
        const prices = {};
        for (const line of linesRef.current) {
          const item = byId[line.menu_item_id];
          if (!item) {
            nextProblems[line.menu_item_id] = "gone";
          } else {
            if (!item.is_available) nextProblems[line.menu_item_id] = "soldout";
            if (item.price !== line.price) {
              found.push(`The price of ${item.name} changed from ₹${line.price} to ₹${item.price}.`);
            }
            prices[item.id] = { name: item.name, price: item.price };
          }
        }
        applyMenu(prices);
        setProblems(nextProblems);
        setNotices(found);
      } catch {
        // No fresh menu. The server still checks everything when the order is placed.
      } finally {
        if (!cancelled) setMenuChecked(true);
      }
    })();
    return () => {
      cancelled = true;
    };
    // Runs when the page opens (or the table changes). applyMenu is stable.
  }, [table?.code, applyMenu]);

  // 2. The request id makes a retry safe: the same id means "the same order attempt".
  //    It changes whenever the cart changes, so an edited cart is a new attempt.
  const attempt = useRef({ signature: "", key: "" });
  const signature = useMemo(
    () => lines.map((l) => `${l.menu_item_id}x${l.quantity}`).join(","),
    [lines]
  );
  const requestId = () => {
    if (attempt.current.signature !== signature) {
      attempt.current = { signature, key: crypto.randomUUID() };
    }
    return attempt.current.key;
  };

  const blocked = lines.some((l) => problems[l.menu_item_id]);
  const canOrder = user && ORDERING_ROLES.includes(user.role);

  const placeOrder = async () => {
    setError("");
    setPlacing(true);
    try {
      const order = await apiFetch("/orders", {
        method: "POST",
        body: {
          table_code: table.code,
          items: lines.map((l) => ({ menu_item_id: l.menu_item_id, quantity: l.quantity })),
          client_request_id: requestId(),
          // What the customer is looking at. The server refuses the order if it differs.
          expected_total: total,
        },
      });
      clear();
      // The order page shows the confirmation and keeps following the status.
      navigate(`/orders/${order.id}`, { replace: true });
    } catch (e) {
      handleOrderError(e);
    } finally {
      setPlacing(false);
    }
  };

  const handleOrderError = (e) => {
    const detail = e instanceof ApiError ? e.detail : null;
    const code = detail && typeof detail === "object" ? detail.code : null;

    if (code === "PRICE_CHANGED") {
      // Nothing was saved. Show the server's prices and let the customer confirm again.
      const prices = {};
      const found = [];
      for (const line of detail.lines) {
        prices[line.menu_item_id] = { name: line.name, price: line.unit_price };
        const old = lines.find((l) => l.menu_item_id === line.menu_item_id);
        if (old && old.price !== line.unit_price) {
          found.push(`The price of ${line.name} changed from ₹${old.price} to ₹${line.unit_price}.`);
        }
      }
      applyMenu(prices);
      setNotices(found);
      setError(`Prices changed. The new total is ₹${detail.total}. Please review and confirm again.`);
    } else if (code === "ITEMS_UNAVAILABLE") {
      const next = {};
      for (const id of detail.unknown) next[id] = "gone";
      for (const dish of detail.sold_out) next[dish.menu_item_id] = "soldout";
      setProblems((current) => ({ ...current, ...next }));
      setError("Some dishes cannot be ordered right now. Remove them to continue.");
    } else if (code === "TABLE_NOT_FOUND") {
      setError("This table's QR code is no longer valid. Please scan the QR code on your table again.");
    } else if (e instanceof ApiError && e.status === 401) {
      setError("Your session has ended. Please sign in again; your cart is saved.");
    } else {
      setError(e.message || "Could not place the order. Please try again.");
    }
  };

  // ---- what to show -----------------------------------------------------------

  return (
    <section className="section">
      <div className="container cart">
        <TableBanner />
        <h1>Your cart</h1>

        {!table && (
          <p className="hint">
            To order, scan the QR code on your table. <Link to="/menu">Browse the menu</Link>
          </p>
        )}

        {table && lines.length === 0 && (
          <p>
            Your cart is empty. <Link to="/menu">Choose some dishes</Link>
          </p>
        )}

        {notices.map((text) => (
          <p key={text} className="cart__notice" role="status">{text}</p>
        ))}

        {table && lines.length > 0 && (
          <>
            <ul className="cart__lines">
              {lines.map((line) => {
                const problem = problems[line.menu_item_id];
                return (
                  <li key={line.menu_item_id} className={`cart__line${problem ? " cart__line--bad" : ""}`}>
                    <div className="cart__what">
                      <strong>{line.name}</strong>
                      <span className="hint">₹{line.price} each</span>
                      {problem === "soldout" && <span className="badge badge--soldout">Sold out</span>}
                      {problem === "gone" && <span className="badge badge--soldout">No longer on the menu</span>}
                    </div>
                    {problem ? (
                      <button type="button" className="btn btn--ghost btn--small" onClick={() => remove(line.menu_item_id)}>
                        Remove
                      </button>
                    ) : (
                      <Stepper
                        quantity={line.quantity}
                        label={line.name}
                        onAdd={() => add({ id: line.menu_item_id, name: line.name, price: line.price })}
                        onRemove={() => decrease(line.menu_item_id)}
                      />
                    )}
                    <span className="cart__linetotal">₹{line.price * line.quantity}</span>
                  </li>
                );
              })}
            </ul>

            <div className="cart__total">
              <span>Total</span>
              <strong>₹{total}</strong>
            </div>

            {error && <p className="signin__error" role="alert">{error}</p>}

            {authLoading ? null : !user ? (
              <div className="cart__signin">
                <p>Sign in with Google to place your order. Your cart is saved.</p>
                {GOOGLE_CLIENT_ID ? (
                  <GoogleLogin
                    text="continue_with"
                    onSuccess={async (result) => {
                      setSignInError("");
                      try {
                        await signInWithGoogle(result.credential);
                      } catch (e) {
                        setSignInError(e.message);
                      }
                    }}
                    onError={() => setSignInError("Google sign-in failed")}
                  />
                ) : (
                  <p className="signin__error" role="alert">
                    Google sign-in is not set up yet (VITE_GOOGLE_CLIENT_ID).
                  </p>
                )}
                {signInError && <p className="signin__error" role="alert">{signInError}</p>}
              </div>
            ) : !canOrder ? (
              <p className="hint">Staff accounts cannot place orders. Sign in as a customer to order.</p>
            ) : (
              <button
                type="button"
                className="btn btn--primary cart__place"
                disabled={placing || blocked || !menuChecked}
                onClick={placeOrder}
              >
                {placing ? "Placing your order…" : `Place order · ₹${total}`}
              </button>
            )}
            {blocked && <p className="hint">Remove the unavailable dishes to place your order.</p>}
          </>
        )}
      </div>
    </section>
  );
}
