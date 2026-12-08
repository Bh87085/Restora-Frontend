import { useEffect, useState } from "react";

import { apiFetch } from "../shared/api.js";

// The customer menu refetches every 30 minutes, so a kitchen "sold out" toggle
// shows up without a manual reload. The backend re-checks at order time anyway.
const REFRESH_MS = 30 * 60 * 1000;

function VegMark({ isVeg }) {
  return (
    <span
      className={`vegmark ${isVeg ? "vegmark--veg" : "vegmark--nonveg"}`}
      role="img"
      aria-label={isVeg ? "Vegetarian" : "Non-vegetarian"}
    />
  );
}

function DishCard({ item }) {
  const soldOut = !item.is_available;
  // If the photo fails to load (or the dish has none), show a plain placeholder.
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = item.image_url && !imageFailed;

  return (
    <article className={`dish${soldOut ? " dish--soldout" : ""}`}>
      <div className="dish__image">
        {showImage ? (
          <img
            src={item.image_url}
            alt={item.name}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="dish__noimage" aria-hidden="true">🍽</span>
        )}
        {soldOut && <span className="badge badge--soldout dish__soldout">Sold out</span>}
      </div>

      <div className="dish__body">
        <div className="dish__top">
          <VegMark isVeg={item.is_veg} />
          <h3>{item.name}</h3>
          <span className="dish__price">₹{item.price}</span>
        </div>
        {item.description && <p className="dish__desc">{item.description}</p>}
        {item.prep_time_minutes != null && (
          <p className="dish__meta">{item.prep_time_minutes} min</p>
        )}
      </div>
    </article>
  );
}

export default function MenuPage() {
  const [menu, setMenu] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const data = await apiFetch("/menu");
        if (!cancelled) {
          setMenu(data);
          setError("");
        }
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    };

    load();
    const timer = setInterval(load, REFRESH_MS);
    // Stop the timer and ignore late answers when the page is closed.
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return (
    <section className="section">
      <div className="container">
        <h1>Our menu</h1>
        <p className="section__lead">Greyed-out dishes are sold out right now.</p>

        {error && <p className="signin__error" role="alert">{error}</p>}
        {!menu && !error && <p>Loading the menu…</p>}
        {menu && menu.categories.length === 0 && <p>The menu is empty for now.</p>}

        {menu?.categories.map((category) => (
          <div key={category.id} className="menu__category">
            <h2>{category.name}</h2>
            <div className="menu__grid">
              {category.items.map((item) => <DishCard key={item.id} item={item} />)}
            </div>
          </div>
        ))}

        <p className="hint menu__credit">
          Dish photos: Wikimedia Commons contributors, shared under free Creative Commons
          licences.
        </p>
      </div>
    </section>
  );
}
