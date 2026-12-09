import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { useTable } from "../table/TableContext.jsx";

const CartContext = createContext(null);

// Most of one dish in one order. The backend enforces the same limit.
export const MAX_QUANTITY = 20;

// One localStorage key per table code, so a cart never mixes between tables.
const keyFor = (code) => `restora_cart_${code}`;

// A cart line: { menu_item_id, quantity, name, price }.
// name and price are what the customer SAW. They are for display only: the server never
// reads them, it prices the order again from the database.
function isValidLine(line) {
  return (
    line &&
    Number.isInteger(line.menu_item_id) &&
    Number.isInteger(line.quantity) &&
    line.quantity >= 1 &&
    line.quantity <= MAX_QUANTITY &&
    typeof line.name === "string" &&
    Number.isInteger(line.price) &&
    line.price >= 0
  );
}

function readLines(code) {
  if (!code) return [];
  try {
    const value = JSON.parse(localStorage.getItem(keyFor(code)));
    // The stored text can be edited by anyone: keep only well-formed lines.
    return Array.isArray(value) ? value.filter(isValidLine) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const { table } = useTable();
  const code = table?.code ?? null;

  // The lines are remembered together with the table they belong to. When the table
  // changes (a new QR scan), the other table's cart is loaded instead.
  const [state, setState] = useState(() => ({ code, lines: readLines(code) }));
  if (state.code !== code) setState({ code, lines: readLines(code) });
  const lines = state.code === code ? state.lines : [];

  useEffect(() => {
    if (!code || state.code !== code) return;
    try {
      localStorage.setItem(keyFor(code), JSON.stringify(state.lines));
    } catch {
      // Storage can be blocked (private mode). The cart still works for this visit.
    }
  }, [code, state]);

  const update = useCallback(
    (change) => setState((prev) => ({ ...prev, lines: change(prev.lines) })),
    []
  );

  // item: { id, name, price } straight from the menu.
  const add = useCallback(
    (item) =>
      update((current) => {
        const existing = current.find((l) => l.menu_item_id === item.id);
        if (!existing) {
          return [...current, { menu_item_id: item.id, quantity: 1, name: item.name, price: item.price }];
        }
        if (existing.quantity >= MAX_QUANTITY) return current;
        // Refresh the shown name and price to what the menu says now.
        return current.map((l) =>
          l.menu_item_id === item.id
            ? { ...l, quantity: l.quantity + 1, name: item.name, price: item.price }
            : l
        );
      }),
    [update]
  );

  // Removes one; the line disappears when it reaches zero.
  const decrease = useCallback(
    (menuItemId) =>
      update((current) =>
        current
          .map((l) => (l.menu_item_id === menuItemId ? { ...l, quantity: l.quantity - 1 } : l))
          .filter((l) => l.quantity > 0)
      ),
    [update]
  );

  const remove = useCallback(
    (menuItemId) => update((current) => current.filter((l) => l.menu_item_id !== menuItemId)),
    [update]
  );

  const clear = useCallback(() => update(() => []), [update]);

  // prices: { [menu_item_id]: { name, price } } from the menu (or from a 409 answer).
  // Refreshes what the cart SHOWS. Quantities are never touched.
  const applyMenu = useCallback(
    (prices) =>
      update((current) =>
        current.map((l) => {
          const fresh = prices[l.menu_item_id];
          return fresh ? { ...l, name: fresh.name, price: fresh.price } : l;
        })
      ),
    [update]
  );

  const value = useMemo(
    () => ({
      lines,
      count: lines.reduce((sum, l) => sum + l.quantity, 0),
      // An estimate from the prices the customer saw. The server's total is the real one.
      total: lines.reduce((sum, l) => sum + l.price * l.quantity, 0),
      quantityOf: (menuItemId) => lines.find((l) => l.menu_item_id === menuItemId)?.quantity ?? 0,
      add,
      decrease,
      remove,
      clear,
      applyMenu,
    }),
    [lines, add, decrease, remove, clear, applyMenu]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside <CartProvider>");
  return context;
}
