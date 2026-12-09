import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";

import { useAuth } from "../shared/auth/AuthContext.jsx";

// Where a signed-in person belongs. Someone still on a temporary password must change it
// first; other staff go to their page; everyone else to the home page.
function homeFor(user) {
  if (!user.staff_id) return "/";
  return user.must_change_password ? "/staff/change-password" : "/staff";
}

// Waiters and kitchen staff sign in here with a Staff ID and password.
// (Customers and the admin use the Google button instead.)
export default function StaffLoginPage() {
  const { user, loading, staffLogin } = useAuth();
  const navigate = useNavigate();
  const [staffId, setStaffId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (loading) return <section className="section"><div className="container">Loading…</div></section>;
  // Already signed in: staff go to their page, everyone else to the home page.
  if (user) return <Navigate to={homeFor(user)} replace />;

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const signedIn = await staffLogin(staffId, password);
      navigate(homeFor(signedIn));
    } catch (e) {
      // The server uses one message for every failure, so we just show it.
      setError(e.message);
      setPassword("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="section">
      <div className="container stafflogin">
        <h1>Staff login</h1>
        <p className="section__lead">
          For waiters and kitchen staff. Use the Staff ID and password the admin gave you.
        </p>

        <form className="card stafflogin__form" onSubmit={submit}>
          <label>
            Staff ID
            <input
              required
              maxLength={20}
              autoComplete="username"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="W-0001"
              value={staffId}
              onChange={(e) => setStaffId(e.target.value)}
            />
          </label>

          <label>
            Password
            <input
              required
              type="password"
              maxLength={128}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {error && <p className="signin__error" role="alert">{error}</p>}

          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </section>
  );
}
