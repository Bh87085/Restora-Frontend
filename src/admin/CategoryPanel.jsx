import { useState } from "react";

import { apiFetch } from "../shared/api.js";

// Admin tools for categories: add, rename, reorder, hide and show.
// `onSaved` receives the row the server returns, so the page always shows database truth.

function AddCategory({ onSaved }) {
  const [name, setName] = useState("");
  const [order, setOrder] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const body = { name: name.trim() };
      if (order !== "") body.display_order = Number(order);
      onSaved(await apiFetch("/admin/categories", { method: "POST", body }));
      setName("");
      setOrder("");
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="catform" onSubmit={submit}>
      <input
        required maxLength={100} placeholder="New category name"
        aria-label="New category name" value={name} onChange={(e) => setName(e.target.value)}
      />
      <input
        type="number" min="0" step="1" placeholder="Order"
        aria-label="Display order" value={order} onChange={(e) => setOrder(e.target.value)}
      />
      <button type="submit" className="btn btn--primary btn--small" disabled={saving}>
        {saving ? "Adding…" : "Add category"}
      </button>
      {error && <p className="signin__error" role="alert">{error}</p>}
    </form>
  );
}

function CategoryRow({ category, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [order, setOrder] = useState(category.display_order);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const patch = async (body) => {
    setBusy(true);
    setError("");
    try {
      onSaved(await apiFetch(`/admin/categories/${category.id}`, { method: "PATCH", body }));
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const save = async (event) => {
    event.preventDefault();
    // Send only what changed.
    const body = {};
    if (name.trim() !== category.name) body.name = name.trim();
    if (Number(order) !== category.display_order) body.display_order = Number(order);
    if (Object.keys(body).length === 0 || (await patch(body))) setEditing(false);
  };

  if (editing) {
    return (
      <form className="admin__row" onSubmit={save}>
        <input
          required maxLength={100} aria-label="Category name"
          value={name} onChange={(e) => setName(e.target.value)}
        />
        <input
          required type="number" min="0" step="1" aria-label="Display order"
          value={order} onChange={(e) => setOrder(e.target.value)}
        />
        <span className="admin__actions">
          <button type="submit" className="btn btn--primary btn--small" disabled={busy}>
            Save
          </button>
          <button
            type="button" className="btn btn--ghost btn--small"
            onClick={() => {
              setName(category.name);
              setOrder(category.display_order);
              setError("");
              setEditing(false);
            }}
          >
            Cancel
          </button>
        </span>
        {error && <p className="signin__error" role="alert">{error}</p>}
      </form>
    );
  }

  return (
    <div className={`admin__row${category.is_active ? "" : " admin__row--archived"}`}>
      <span className="admin__name">{category.name}</span>
      <span className="admin__price">#{category.display_order}</span>
      <span className="admin__status">
        {category.is_active ? (
          <span className="badge">Visible</span>
        ) : (
          <span className="badge badge--soldout">Hidden</span>
        )}
      </span>
      <span className="admin__actions">
        <button
          type="button" className="btn btn--ghost btn--small"
          onClick={() => setEditing(true)}
        >
          Edit
        </button>
        <button
          type="button" className="btn btn--ghost btn--small" disabled={busy}
          onClick={() => patch({ is_active: !category.is_active })}
        >
          {category.is_active ? "Hide" : "Show"}
        </button>
      </span>
      {error && <p className="signin__error" role="alert">{error}</p>}
    </div>
  );
}

export default function CategoryPanel({ categories, onSaved }) {
  return (
    <div className="card catpanel">
      <h3>Categories</h3>
      <p className="hint">
        The number sets the order on the customer menu (smaller comes first). A hidden
        category and its dishes disappear from the customer menu.
      </p>
      <div className="admin__table">
        {categories.map((c) => (
          <CategoryRow key={c.id} category={c} onSaved={onSaved} />
        ))}
      </div>
      <AddCategory onSaved={onSaved} />
    </div>
  );
}
