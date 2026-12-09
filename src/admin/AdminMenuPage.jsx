import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

import { apiFetch } from "../shared/api.js";
import { useAuth } from "../shared/auth/AuthContext.jsx";
import AdminNav from "./AdminNav.jsx";
import CategoryPanel from "./CategoryPanel.jsx";
import DishForm from "./DishForm.jsx";

// Admin view of the menu: every dish, including archived ones, with quick actions.
// The role check here only hides the page. The real protection is the backend:
// every /admin route answers 403 to anyone who is not the admin.
export default function AdminMenuPage() {
  const { user, loading } = useAuth();
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null); // the dish whose request is running
  const [ready, setReady] = useState(false);
  // Which form is open: null (none), "new" (add a dish) or a dish id (edit that dish).
  const [formFor, setFormFor] = useState(null);

  const isAdmin = user?.role === "admin";

  const load = useCallback(async () => {
    try {
      const [cats, dishes] = await Promise.all([
        apiFetch("/admin/categories"),
        apiFetch("/admin/menu-items"),
      ]);
      setCategories(cats);
      setItems(dishes);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  if (loading) return <section className="section"><div className="container">Loading…</div></section>;
  if (!isAdmin) return <Navigate to="/" replace />;

  // Send one change, then replace that dish with the row the server returns.
  const change = async (item, path, body) => {
    setBusyId(item.id);
    setError("");
    try {
      const updated = await apiFetch(path, { method: "PATCH", body });
      setItems((all) => all.map((i) => (i.id === updated.id ? updated : i)));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const activeCategories = categories.filter((c) => c.is_active);

  // The server returns the saved row. Add it to the list, or replace the edited one.
  const saved = (dish) => {
    setItems((all) =>
      all.some((i) => i.id === dish.id)
        ? all.map((i) => (i.id === dish.id ? dish : i))
        : [...all, dish],
    );
    setFormFor(null);
  };

  // Same idea for categories: add the new row, or replace the changed one.
  const categorySaved = (category) =>
    setCategories((all) =>
      (all.some((c) => c.id === category.id)
        ? all.map((c) => (c.id === category.id ? category : c))
        : [...all, category]
      ).sort((a, b) => a.display_order - b.display_order || a.id - b.id),
    );

  const toggleAvailability = (item) =>
    change(item, `/menu-items/${item.id}/availability`, { is_available: !item.is_available });

  const toggleArchive = (item) =>
    change(item, `/admin/menu-items/${item.id}`, { is_active: !item.is_active });

  return (
    <section className="section">
      <div className="container">
        <AdminNav />
        <h1>Manage menu</h1>
        <p className="section__lead">
          Every dish, including archived ones. Archiving hides a dish from customers but keeps
          it for old orders.
        </p>

        {ready && <CategoryPanel categories={categories} onSaved={categorySaved} />}

        {formFor === "new" ? (
          <DishForm
            categories={activeCategories}
            onSaved={saved}
            onCancel={() => setFormFor(null)}
          />
        ) : (
          <button
            type="button"
            className="btn btn--primary btn--small"
            onClick={() => setFormFor("new")}
          >
            + Add dish
          </button>
        )}

        {error && <p className="signin__error" role="alert">{error}</p>}
        {!ready && <p>Loading…</p>}
        {ready && items.length === 0 && <p>No dishes yet.</p>}

        {categories.map((category) => {
          const dishes = items.filter((i) => i.category_id === category.id);
          if (dishes.length === 0) return null;
          return (
            <div key={category.id} className="menu__category">
              <h2>
                {category.name}
                {!category.is_active && <span className="badge badge--soldout"> hidden</span>}
              </h2>
              <div className="admin__table" role="table">
                {dishes.map((item) =>
                  formFor === item.id ? (
                    <DishForm
                      key={item.id}
                      item={item}
                      categories={activeCategories}
                      onSaved={saved}
                      onCancel={() => setFormFor(null)}
                    />
                  ) : (
                  <div
                    key={item.id}
                    role="row"
                    className={`admin__row${item.is_active ? "" : " admin__row--archived"}`}
                  >
                    <span
                      className={`vegmark ${item.is_veg ? "vegmark--veg" : "vegmark--nonveg"}`}
                      role="img"
                      aria-label={item.is_veg ? "Vegetarian" : "Non-vegetarian"}
                    />
                    <span className="admin__name">{item.name}</span>
                    <span className="admin__price">₹{item.price}</span>
                    <span className="admin__status">
                      {!item.is_active ? (
                        <span className="badge badge--soldout">Archived</span>
                      ) : item.is_available ? (
                        <span className="badge">Available</span>
                      ) : (
                        <span className="badge badge--soldout">Sold out</span>
                      )}
                    </span>
                    <span className="admin__actions">
                      <button
                        type="button"
                        className="btn btn--ghost btn--small"
                        onClick={() => setFormFor(item.id)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn--ghost btn--small"
                        disabled={busyId === item.id || !item.is_active}
                        onClick={() => toggleAvailability(item)}
                      >
                        {item.is_available ? "Mark sold out" : "Mark available"}
                      </button>
                      <button
                        type="button"
                        className="btn btn--ghost btn--small"
                        disabled={busyId === item.id}
                        onClick={() => toggleArchive(item)}
                      >
                        {item.is_active ? "Archive" : "Restore"}
                      </button>
                    </span>
                  </div>
                  ),
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
