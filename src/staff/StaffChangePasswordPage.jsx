import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";

import { apiFetch } from "../shared/api.js";
import { useAuth } from "../shared/auth/AuthContext.jsx";

const MIN_LENGTH = 8;

// Used twice: forced after the first login (temporary password), and later whenever a
// staff member wants a new password.
export default function StaffChangePasswordPage() {
  const { user, loading, updateUser } = useAuth();
  const navigate = useNavigate();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (loading) return <section className="section"><div className="container">Loading…</div></section>;
  if (!user) return <Navigate to="/staff/login" replace />;
  if (!user.staff_id) return <Navigate to="/" replace />; // only staff have a password

  const forced = user.must_change_password;

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    // Easy mistakes are caught here. The server checks everything again.
    if (next.length < MIN_LENGTH) {
      setError(`The new password must be at least ${MIN_LENGTH} characters.`);
      return;
    }
    if (next === current) {
      setError("The new password must be different from the current one.");
      return;
    }
    if (next !== confirm) {
      setError("The two new passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      // The reply is the updated user (must_change_password is now false).
      const updated = await apiFetch("/auth/change-password", {
        method: "POST",
        body: { current_password: current, new_password: next },
      });
      updateUser(updated);
      navigate("/staff", { state: { passwordChanged: true } });
    } catch (e) {
      setError(e.message);
      setCurrent("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="section">
      <div className="container stafflogin">
        <h1>{forced ? "Choose your own password" : "Change password"}</h1>
        <p className="section__lead">
          {forced
            ? "You signed in with a temporary password. Pick a new one before you continue."
            : "Enter your current password, then the new one."}
        </p>

        <form className="card stafflogin__form" onSubmit={submit}>
          <label>
            {forced ? "Temporary password" : "Current password"}
            <input
              required type="password" maxLength={128} autoComplete="current-password"
              value={current} onChange={(e) => setCurrent(e.target.value)}
            />
          </label>

          <label>
            New password
            <input
              required type="password" minLength={MIN_LENGTH} maxLength={128}
              autoComplete="new-password"
              value={next} onChange={(e) => setNext(e.target.value)}
            />
            <span className="hint">At least {MIN_LENGTH} characters. A longer phrase is stronger.</span>
          </label>

          <label>
            Confirm new password
            <input
              required type="password" maxLength={128} autoComplete="new-password"
              value={confirm} onChange={(e) => setConfirm(e.target.value)}
            />
          </label>

          {error && <p className="signin__error" role="alert">{error}</p>}
          <p className="hint">Several wrong attempts lock your account for a while.</p>

          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? "Saving…" : "Change password"}
          </button>
        </form>
      </div>
    </section>
  );
}
