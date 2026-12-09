import { createContext, useCallback, useContext, useEffect, useState } from "react";

import { ApiError, apiFetch, clearToken, getToken, setToken } from "../api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // True while we check a token left over from an earlier visit.
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  // On page load: if a token is stored, ask the backend who it belongs to.
  useEffect(() => {
    if (!getToken()) return;
    apiFetch("/auth/me")
      .then(setUser)
      .catch((error) => {
        // Only forget the token if the backend rejected it, not if the network failed.
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          clearToken();
        }
      })
      .finally(() => setLoading(false));
  }, []);

  // Called with the Google ID token from the Google button.
  const signInWithGoogle = useCallback(async (idToken) => {
    const data = await apiFetch("/auth/google", {
      method: "POST",
      body: { id_token: idToken },
    });
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  }, []);

  // Waiter / kitchen sign-in: Staff ID + password. Same token handling as Google sign-in.
  const staffLogin = useCallback(async (staffId, password) => {
    const data = await apiFetch("/auth/staff/login", {
      method: "POST",
      body: { staff_id: staffId.trim(), password },
    });
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  }, []);

  // Logout = the client discards its token (no server-side revocation in v1).
  const signOut = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signInWithGoogle, staffLogin, updateUser: setUser, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
