"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { apiFetch } from "@/lib/apiFetch";

const API_BASE = "http://localhost:4000";

// Old builds kept the JWT here; it is removed on load so it can't be stolen.
const LEGACY_TOKEN_KEY = "token";

// getToken() can't return the real JWT any more (it's in an httpOnly cookie
// the page can't read). Components only use it as "am I signed in?" before
// calling the API, so it returns this placeholder when signed in, else null.
const COOKIE_SESSION = "cookie-session";

const AuthContext = createContext(null);

function clearLegacyToken() {
  try {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  } catch {
    /* ignore storage errors */
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // On load, ask the API who we are; the browser sends the session cookie.
  useEffect(() => {
    let cancelled = false;
    clearLegacyToken();

    async function loadMe() {
      try {
        const res = await apiFetch(`${API_BASE}/api/auth/me`);
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        setUser(res.ok && data.success ? data.user : null);
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setIsLoaded(true);
      }
    }

    loadMe();
    return () => {
      cancelled = true;
    };
  }, []);

  const applySession = useCallback((nextUser) => {
    setUser(nextUser || null);
    setIsLoaded(true);
  }, []);

  const register = useCallback(
    async ({ name, email, password }) => {
      try {
        const res = await apiFetch(`${API_BASE}/api/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
          return { ok: false, error: data.message || "Registration failed" };
        }
        applySession(data.user);
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error" };
      }
    },
    [applySession]
  );

  const login = useCallback(
    async ({ email, password }) => {
      try {
        const res = await apiFetch(`${API_BASE}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
          return { ok: false, error: data.message || "Login failed" };
        }
        applySession(data.user);
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error" };
      }
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    setUser(null);
    try {
      await apiFetch(`${API_BASE}/api/auth/logout`, { method: "POST" });
    } catch {
      /* the local state is cleared either way */
    }
  }, []);

  // Clerk-compatible: accepts (and ignores) an options arg, returns a promise.
  // Returns a placeholder, not a JWT (see COOKIE_SESSION above).
  const getToken = useCallback(
    async () => (user ? COOKIE_SESSION : null),
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      token: user ? COOKIE_SESSION : null,
      isLoaded,
      isSignedIn: Boolean(user),
      getToken,
      login,
      register,
      logout,
      signOut: logout,
    }),
    [user, isLoaded, getToken, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an <AuthProvider>");
  }
  return ctx;
}

// Drop-in replacements for the Clerk <SignedIn> / <SignedOut> components.
export function SignedIn({ children }) {
  const { isSignedIn } = useAuth();
  return isSignedIn ? <>{children}</> : null;
}

export function SignedOut({ children }) {
  const { isSignedIn, isLoaded } = useAuth();
  return isLoaded && !isSignedIn ? <>{children}</> : null;
}
