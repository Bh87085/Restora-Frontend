import { useState } from "react";

import { apiFetch } from "../shared/api.js";

// One form for both adding and editing a dish. Pass `item` to edit, leave it out to add.
// The server is the real validator (price range, URL shape, duplicate names); this form
// only makes the common mistakes hard and shows the server's message when it says no.

function start(item) {
  return {
    category_id: item?.category_id ?? "",
    name: item?.name ?? "",
    description: item?.description ?? "",
    price: item?.price ?? "",
    is_veg: item ? String(item.is_veg) : "", // "" = not chosen yet, so it must be picked
    prep_time_minutes: item?.prep_time_minutes ?? "",
    image_url: item?.image_url ?? "",
  };
}

// Form text -> the value the API expects. Empty optional fields become null.
function toApi(form) {
  return {
    category_id: Number(form.category_id),
    name: form.name.trim(),
    description: form.description.trim() || null,
    price: Number(form.price),
    is_veg: form.is_veg === "true",
    prep_time_minutes: form.prep_time_minutes === "" ? null : Number(form.prep_time_minutes),
    image_url: form.image_url.trim() || null,
  };
}

export default function DishForm({ item, categories, onSaved, onCancel }) {
  const [form, setForm] = useState(() => start(item));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (field) => (event) => setForm((f) => ({ ...f, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const values = toApi(form);
      let saved;
      if (item) {
        // Edit: send only what changed (PATCH), so nothing else is touched.
        const before = toApi(start(item));
        const changes = Object.fromEntries(
          Object.entries(values).filter(([key, value]) => value !== before[key]),
        );
        if (Object.keys(changes).length === 0) {
          onCancel();
          return;
        }
        saved = await apiFetch(`/admin/menu-items/${item.id}`, { method: "PATCH", body: changes });
      } else {
        saved = await apiFetch("/admin/menu-items", { method: "POST", body: values });
      }
      onSaved(saved);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card dishform" onSubmit={submit}>
      <h3>{item ? `Edit ${item.name}` : "Add a dish"}</h3>

      <div className="dishform__grid">
        <label>
          Category
          <select required value={form.category_id} onChange={set("category_id")}>
            <option value="" disabled>Choose…</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>

        <label>
          Name
          <input required maxLength={150} value={form.name} onChange={set("name")} />
        </label>

        <label>
          Price (₹, whole rupees)
          <input
            required type="number" min="0" max="100000" step="1"
            value={form.price} onChange={set("price")}
          />
        </label>

        <label>
          Veg or non-veg
          <select required value={form.is_veg} onChange={set("is_veg")}>
            <option value="" disabled>Choose…</option>
            <option value="true">Vegetarian</option>
            <option value="false">Non-vegetarian</option>
          </select>
        </label>

        <label>
          Prep time (minutes, optional)
          <input
            type="number" min="1" max="600" step="1"
            value={form.prep_time_minutes} onChange={set("prep_time_minutes")}
          />
        </label>

        <label>
          Photo link (optional)
          <input
            type="url" maxLength={500} placeholder="https://…"
            value={form.image_url} onChange={set("image_url")}
          />
        </label>
      </div>

      <label className="dishform__wide">
        Description (optional)
        <textarea
          rows={2} maxLength={1000}
          value={form.description} onChange={set("description")}
        />
      </label>

      {error && <p className="signin__error" role="alert">{error}</p>}

      <div className="dishform__buttons">
        <button type="submit" className="btn btn--primary btn--small" disabled={saving}>
          {saving ? "Saving…" : item ? "Save changes" : "Add dish"}
        </button>
        <button type="button" className="btn btn--ghost btn--small" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
