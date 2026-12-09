import { useCallback, useEffect, useState } from "react";

import { apiFetch } from "../shared/api.js";
import VegMark from "../shared/components/VegMark.jsx";

// Kitchen: mark dishes sold out (an ingredient ran out) or available again.
// It uses the public menu to list dishes and the availability route to change one.
// No prices and no editing here: those belong to the admin.
export default function KitchenAvailabilityPage() {
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    try {
      const menu = await apiFetch("/menu");
      setCategories(menu.categories);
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

  const toggle = async (item) => {
    setBusyId(item.id);
    setError("");
    try {
      // Only this one field is sent, so a price can never be changed from here.
      const updated = await apiFetch(`/menu-items/${item.id}/availability`, {
        method: "PATCH",
        body: { is_available: !item.is_available },
      });
      // Use what the server saved, not what we asked for.
      setCategories((all) =>
        all.map((category) => ({
          ...category,
          items: category.items.map((i) =>
            i.id === updated.id ? { ...i, is_available: updated.is_available } : i,
          ),
        })),
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <h1>Menu availability</h1>
      <p className="section__lead">
        Mark a dish <strong>sold out</strong> when an ingredient runs out, and{" "}
        <strong>available</strong> again when it is back. Customers see sold-out dishes greyed out
        and cannot order them.
      </p>

      <button type="button" className="btn btn--ghost btn--small" onClick={load}>
        Refresh
      </button>

      {error && <p className="signin__error" role="alert">{error}</p>}
      {!ready && <p>Loading…</p>}
      {ready && !error && categories.length === 0 && <p>There are no dishes on the menu yet.</p>}

      {categories.map((category) => (
        <div key={category.id} className="menu__category">
          <h2>{category.name}</h2>
          <div className="admin__table">
            {category.items.map((item) => (
              <div
                key={item.id}
                className={`admin__row${item.is_available ? "" : " admin__row--archived"}`}
              >
                <VegMark isVeg={item.is_veg} />
                <span className="admin__name">{item.name}</span>
                {item.prep_time_minutes != null && (
                  <span className="hint">{item.prep_time_minutes} min</span>
                )}
                <span className="admin__status">
                  {item.is_available ? (
                    <span className="badge">Available</span>
                  ) : (
                    <span className="badge badge--soldout">Sold out</span>
                  )}
                </span>
                <button
                  type="button"
                  className="btn btn--ghost btn--small"
                  disabled={busyId === item.id}
                  onClick={() => toggle(item)}
                >
                  {item.is_available ? "Mark sold out" : "Mark available"}
                </button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
