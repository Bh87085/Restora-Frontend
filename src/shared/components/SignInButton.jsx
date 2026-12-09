import { useEffect, useRef, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthContext.jsx";

export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

// Signed out: a "Sign in" button that opens a popup with the Google option.
// Signed in: the user's name and a Sign out button.
export default function SignInButton() {
  const { user, loading, signInWithGoogle, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");

  const wrapRef = useRef(null);
  const navigate = useNavigate();

  // Close the popover on Escape, or on a click anywhere outside it.
  useEffect(() => {
    if (!open) return;
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    const onClick = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  if (loading) return null;

  if (user) {
    return (
      <div className="user">
        {user.picture_url && (
          <img
            className="user__avatar"
            src={user.picture_url}
            alt=""
            referrerPolicy="no-referrer"
          />
        )}
        <Link to={user.staff_id ? "/staff" : "/account"} className="user__name">
          {user.full_name || user.email}
        </Link>
        <button type="button" className="btn btn--ghost btn--small" onClick={signOut}>
          Sign out
        </button>
      </div>
    );
  }

  const togglePopover = () => {
    setError("");
    setOpen((isOpen) => !isOpen);
  };

  return (
    <div className="signin-wrap" ref={wrapRef}>
      <button
        type="button"
        className="btn btn--primary"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={togglePopover}
      >
        Sign in
      </button>

      {open && (
        <div className="popover" role="dialog" aria-label="Sign in">
          <h2>Sign in to Restora</h2>
          <p>Use your Google account. No password needed.</p>

          {GOOGLE_CLIENT_ID ? (
            <div className="popover__google">
              <GoogleLogin
                text="signin_with"
                onSuccess={async (result) => {
                  setError("");
                  try {
                    await signInWithGoogle(result.credential);
                    setOpen(false);
                    navigate("/account"); // the page after sign-in
                  } catch (e) {
                    setError(e.message);
                  }
                }}
                onError={() => setError("Google sign-in failed")}
              />
            </div>
          ) : (
            <p className="signin__error" role="alert">
              Google sign-in is not set up yet. Add VITE_GOOGLE_CLIENT_ID to
              Restora-Frontend/.env and restart the dev server.
            </p>
          )}

          {error && <p className="signin__error" role="alert">{error}</p>}
        </div>
      )}
    </div>
  );
}
