import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";

import { apiFetch } from "../shared/api.js";
import { useAuth } from "../shared/auth/AuthContext.jsx";
import LiveStatus from "../shared/components/LiveStatus.jsx";
import { dashboardGroups } from "../shared/dashboard/dashboardCards.js";
import { useLiveOrders } from "../shared/realtime/useLiveOrders.js";
import AdminNav from "./AdminNav.jsx";

// Admin: the numbers of the day. Loads when opened and again whenever a live order or
// payment event arrives, so the cards move while the admin watches.
export default function AdminDashboardPage() {
  const { user, loading } = useAuth();
  const isAdmin = user?.role === "admin";

  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  // A slow answer to an older request must not overwrite a fresher one.
  const latest = useRef(0);

  const load = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const fresh = await apiFetch("/admin/dashboard");
      if (mine !== latest.current) return;
      setData(fresh);
      setError("");
    } catch (e) {
      if (mine === latest.current) setError(e.message);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  const live = useLiveOrders(load, isAdmin);

  if (loading) return <section className="section"><div className="container">Loading…</div></section>;
  if (!isAdmin) return <Navigate to="/" replace />;

  return (
    <section className="section">
      <div className="container">
        <AdminNav />
        <h1>Dashboard</h1>

        <div className="adminfilter">
          {data && <span className="hint">{data.date} · times follow {data.timezone}</span>}
          <LiveStatus live={live} onRefresh={load} />
        </div>

        {error && <p className="signin__error" role="alert">{error}</p>}
        {!data && !error && <p>Loading…</p>}

        {data &&
          dashboardGroups(data).map((group) => (
            <div key={group.title} className="dashgroup">
              <h2>{group.title}</h2>
              <div className="dashgrid">
                {group.cards.map((card) => (
                  <div key={card.key} className={`dashcard${card.warn ? " dashcard--warn" : ""}`}>
                    <span className="dashcard__value">{card.value}</span>
                    <span className="dashcard__label">{card.label}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
      </div>
    </section>
  );
}
