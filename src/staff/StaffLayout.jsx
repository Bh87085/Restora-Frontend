import { NavLink, Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "../shared/auth/AuthContext.jsx";
import { ROLE_LABEL } from "./roles.js";

// One list drives the sidebar. A new staff page is added here, with the roles that may see
// it. (The server checks roles too; this list only decides what to show.)
const STAFF_PAGES = [
  { to: "/staff", label: "Home", end: true, roles: ["waiter", "kitchen"] },
  { to: "/staff/orders", label: "Orders", roles: ["waiter"] },
  { to: "/staff/kitchen", label: "Kitchen", roles: ["kitchen"] },
  { to: "/staff/availability", label: "Menu availability", roles: ["kitchen"] },
  { to: "/staff/change-password", label: "Change password", roles: ["waiter", "kitchen"] },
];

const CHANGE_PASSWORD = "/staff/change-password";

// The frame around every page under /staff: guard, sidebar, and the page itself.
export default function StaffLayout() {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();

  if (loading) return <section className="section"><div className="container">Loading…</div></section>;
  if (!user) return <Navigate to="/staff/login" replace />;
  if (!ROLE_LABEL[user.role]) return <Navigate to="/" replace />; // not a waiter or kitchen member

  // A temporary password allows nothing but choosing a new one (the server blocks the rest).
  const forced = user.must_change_password;
  if (forced && pathname !== CHANGE_PASSWORD) return <Navigate to={CHANGE_PASSWORD} replace />;

  // A page that is not meant for this role (for example a waiter typing the kitchen's
  // address) sends the person back to their own home page.
  const here = STAFF_PAGES.find((page) => page.to === pathname);
  if (here && !here.roles.includes(user.role)) return <Navigate to="/staff" replace />;

  const pages = STAFF_PAGES.filter((page) => page.roles.includes(user.role));

  return (
    <section className="section">
      <div className="container staff">
        <aside className="staff__side">
          <div className="staff__who">
            <strong>{user.full_name}</strong>
            <span className="badge">{ROLE_LABEL[user.role]}</span>
            <code>{user.staff_id}</code>
          </div>

          {forced ? (
            <p className="hint">Choose your own password to unlock the rest of the system.</p>
          ) : (
            <nav className="staff__nav" aria-label="Staff sections">
              {pages.map((page) => (
                <NavLink
                  key={page.to}
                  to={page.to}
                  end={page.end}
                  className={({ isActive }) => `staff__link${isActive ? " staff__link--active" : ""}`}
                >
                  {page.label}
                </NavLink>
              ))}
            </nav>
          )}
        </aside>

        <div className="staff__content">
          <Outlet />
        </div>
      </div>
    </section>
  );
}
