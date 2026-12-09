import { MAX_QUANTITY } from "../cart/CartContext.jsx";

// The "Add" button that turns into  −  2  +  once the dish is in the cart.
export default function Stepper({ quantity, onAdd, onRemove, label }) {
  if (quantity === 0) {
    return (
      <button type="button" className="btn btn--primary btn--small" onClick={onAdd}>
        Add
      </button>
    );
  }
  return (
    <div className="stepper" role="group" aria-label={`Quantity of ${label}`}>
      <button type="button" className="stepper__btn" onClick={onRemove} aria-label={`Remove one ${label}`}>
        −
      </button>
      <span className="stepper__qty" aria-live="polite">{quantity}</span>
      <button
        type="button"
        className="stepper__btn"
        onClick={onAdd}
        disabled={quantity >= MAX_QUANTITY}
        aria-label={`Add one ${label}`}
      >
        +
      </button>
    </div>
  );
}
