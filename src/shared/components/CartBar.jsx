import { Link } from "react-router-dom";

import { useCart } from "../cart/CartContext.jsx";

// A bar at the bottom of the menu: "3 items · ₹490 — View cart". Hidden while the cart is empty.
export default function CartBar() {
  const { count, total } = useCart();
  if (count === 0) return null;

  return (
    <div className="cartbar">
      <span>
        {count} {count === 1 ? "item" : "items"} · ₹{total}
      </span>
      <Link to="/cart" className="btn btn--primary btn--small">View cart</Link>
    </div>
  );
}
