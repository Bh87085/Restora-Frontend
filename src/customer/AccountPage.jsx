import { useState } from "react";
import { Navigate } from "react-router-dom";

import { apiFetch, getToken } from "../shared/api.js";
import { useAuth } from "../shared/auth/AuthContext.jsx";
import { decodeJwt } from "../shared/auth/jwt.js";

const FLOW = [
  "You pick a Google account in the popup. Google gives the browser an ID token, a signed proof of who you are.",
  "The browser sends that ID token to POST /auth/google. It is the only thing the backend needs.",
  "The backend verifies the token with Google's public keys: signature, expiry, and that it was issued for OUR app.",
  "It finds your row in the users table by Google ID, links a staff row the admin pre-added by email, or creates a new customer row.",
  "It signs OUR OWN JWT (user id, role, issue time, expiry) with its secret key and returns it with your user details.",
  "The browser keeps that JWT and sends it as 'Authorization: Bearer ...' on every later request.",
  "On each request the backend checks the signature and expiry, then reloads your row from the database. Your role and active status come from the database, not from the token.",
];

function formatTime(seconds) {
  return new Date(seconds * 1000).toLocaleString();
}

function timeLeft(seconds) {
  const ms = seconds * 1000 - Date.now();
  if (ms <= 0) return "expired";
  const hours = ms / 3_600_000;
  return hours >= 48 ? `${Math.round(hours / 24)} days` : `${hours.toFixed(1)} hours`;
}

export default function AccountPage() {
  const { user, loading } = useAuth();
  const [dbUser, setDbUser] = useState(null);
  const [error, setError] = useState("");
  const [token, setToken] = useState(getToken());

  if (loading) return <section className="section"><div className="container">Loading…</div></section>;
  // Not signed in: back to the landing page.
  if (!user) return <Navigate to="/" replace />;

  // The row as the database returns it right now.
  const shown = dbUser ?? user;
  const jwt = decodeJwt(token);

  const reload = async () => {
    setError("");
    try {
      setDbUser(await apiFetch("/auth/me"));
      // The backend may have swapped in a refreshed token during that call.
      setToken(getToken());
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <section className="section">
      <div className="container account">
        <h1>You are signed in</h1>
        <p className="section__lead">
          This page shows what the backend knows about you and how your session works.
        </p>

        <div className="account__grid">
          <article className="card">
            <h3>Your row in the database</h3>
            <p className="hint">Returned by <code>GET /auth/me</code>, read from the users table.</p>
            <dl className="kv">
              <dt>id</dt><dd>{shown.id}</dd>
              <dt>email</dt><dd>{shown.email}</dd>
              <dt>full_name</dt><dd>{shown.full_name ?? "-"}</dd>
              <dt>role</dt><dd><span className="badge">{shown.role}</span></dd>
              <dt>created_at</dt><dd>{new Date(shown.created_at).toLocaleString()}</dd>
            </dl>
            <button type="button" className="btn btn--ghost btn--small" onClick={reload}>
              Reload from database
            </button>
            {error && <p className="signin__error" role="alert">{error}</p>}
          </article>

          <article className="card">
            <h3>Your JWT</h3>
            {jwt ? (
              <>
                <p className="hint">
                  Three parts joined by dots. We decoded the first two here. Reading a token is
                  not verifying it; only the server can check the signature.
                </p>
                <p className="token" aria-label="The token in three parts">
                  <span className="token__h">{jwt.parts[0]}</span>.
                  <span className="token__p">{jwt.parts[1]}</span>.
                  <span className="token__s">{jwt.parts[2].slice(0, 12)}…</span>
                </p>
                <dl className="kv">
                  <dt>header</dt><dd><code>{JSON.stringify(jwt.header)}</code></dd>
                  <dt>sub (user id)</dt><dd>{jwt.payload.sub}</dd>
                  <dt>role claim</dt><dd>{jwt.payload.role}</dd>
                  <dt>iat (issued)</dt><dd>{formatTime(jwt.payload.iat)}</dd>
                  <dt>exp (expires)</dt><dd>{formatTime(jwt.payload.exp)}</dd>
                  <dt>time left</dt><dd>{timeLeft(jwt.payload.exp)}</dd>
                </dl>
              </>
            ) : (
              <p>No token found in this browser.</p>
            )}
          </article>
        </div>

        <article className="card account__flow">
          <h3>How the sign-in flow worked</h3>
          <ol>
            {FLOW.map((step) => <li key={step}>{step}</li>)}
          </ol>
        </article>
      </div>
    </section>
  );
}
