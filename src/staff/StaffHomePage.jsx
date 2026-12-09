import { Link, Navigate, useLocation } from "react-router-dom";

import { useAuth } from "../shared/auth/AuthContext.jsx";

const ROLE_LABEL = { waiter: "Waiter", kitchen: "Kitchen" };

// The first page a waiter or kitchen member sees after signing in.
// The real dashboards (orders, kitchen queue) come with the order modules.
export default function StaffHomePage() {
  const { user, loading } = useAuth();
  const { state } = useLocation(); // set by the change-password page after a success

  if (loading) return <section className="section"><div className="container">Loading…</div></section>;
  if (!user) return <Navigate to="/staff/login" replace />;
  // Only waiters and kitchen staff belong here. The backend enforces roles too.
  if (!ROLE_LABEL[user.role]) return <Navigate to="/" replace />;

  return (
    <section className="section">
      <div className="container stafflogin">
        <h1>Welcome, {user.full_name}</h1>

        {state?.passwordChanged && (
          <div className="card notice notice--ok" role="status">
            Password changed. Use your new password next time you sign in.
          </div>
        )}

        <div className="card">
          <dl className="kv">
            <dt>Staff ID</dt><dd>{user.staff_id}</dd>
            <dt>Role</dt><dd><span className="badge">{ROLE_LABEL[user.role]}</span></dd>
          </dl>
        </div>

        {user.must_change_password ? (
          <div className="card notice" role="status">
            <h3>Change your password first</h3>
            <p>
              You are using a temporary password. Until you change it, the system blocks every
              other action.
            </p>
            <Link to="/staff/change-password" className="btn btn--primary btn--small">
              Change password
            </Link>
          </div>
        ) : (
          <div className="card">
            <p>
              Your {ROLE_LABEL[user.role].toLowerCase()} dashboard will appear here once the
              order system is built.
            </p>
            <Link to="/staff/change-password" className="btn btn--ghost btn--small">
              Change password
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
