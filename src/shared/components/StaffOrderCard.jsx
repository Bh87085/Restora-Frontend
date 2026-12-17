import { formatTime } from "../orderStatus.js";

// One order as staff see it: number, table, time, dishes and total. The buttons that fit the
// screen (Accept, Start, ...) are passed in as children, so waiter and kitchen share this card.
export default function StaffOrderCard({ order, statusText, children }) {
  return (
    <article className="ordercard">
      <header className="ordercard__head">
        <strong>Order #{order.id}</strong>
        <span className="ordercard__table">Table {order.table_number}</span>
        <span className="hint">{formatTime(order.created_at)}</span>
      </header>

      <ul className="ordercard__items">
        {order.items.map((item) => (
          <li key={item.menu_item_id}>
            <span>{item.quantity} × {item.name}</span>
            <span className="hint">₹{item.line_total}</span>
          </li>
        ))}
      </ul>

      <footer className="ordercard__foot">
        <span className="badge badge--warn">{statusText}</span>
        <strong>₹{order.total}</strong>
        <div className="ordercard__actions">{children}</div>
      </footer>
    </article>
  );
}
