/**
 * Client-side session state.
 *
 *  - The ACCESS TOKEN (short-lived JWT) lives only in memory. It is never written to
 *    localStorage, so a script injected into the page cannot read it from storage.
 *  - The REFRESH TOKEN is an HttpOnly cookie set by the backend. JavaScript cannot read it.
 *    After a page reload the access token is gone, and api.js silently gets a new one from
 *    POST /api/auth/refresh using that cookie.
 *  - Only the non-sensitive profile ({ id, name, email, role }) is kept in localStorage, so the
 *    navbar and route guards can render immediately after a reload. The server still enforces
 *    every permission; this copy is for display only.
 */

const USER_KEY = "user";

let accessToken = null;
const listeners = new Set();

let cachedRaw;
let cachedUser = null;

const storage = () => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};

const notify = () => listeners.forEach((listener) => listener());

/** Returns the stored profile, or null. The same object is returned until the stored value changes. */
export const getUser = () => {
  let raw;

  try {
    raw = storage()?.getItem(USER_KEY) ?? null;
  } catch {
    raw = null;
  }

  if (raw !== cachedRaw) {
    cachedRaw = raw;

    try {
      cachedUser = raw ? JSON.parse(raw) : null;
    } catch {
      cachedUser = null;
    }
  }

  return cachedUser;
};

export const getAccessToken = () => accessToken;

const pickProfile = (user) =>
  user ? { id: user.id, name: user.name, email: user.email, role: user.role } : null;

const writeUser = (user) => {
  try {
    const store = storage();
    if (!store) return;

    if (user) {
      store.setItem(USER_KEY, JSON.stringify(pickProfile(user)));
    } else {
      store.removeItem(USER_KEY);
    }
  } catch {
    // Storage can be unavailable (private mode). The in-memory token still works for this tab.
  }
};

/** Called with the body of POST /login or POST /auth/refresh: { accessToken, user, ... }. */
export const setSession = (authResponse) => {
  accessToken = authResponse?.accessToken ?? null;
  writeUser(authResponse?.user);
  notify();
};

/** Updates the displayed profile (for example after the name is changed) without touching the token. */
export const updateStoredUser = (user) => {
  writeUser(user);
  notify();
};

export const clearSession = () => {
  accessToken = null;
  writeUser(null);
  notify();
};

/** For React's useSyncExternalStore. Also reacts to login / logout in other browser tabs. */
export const subscribe = (listener) => {
  listeners.add(listener);

  const onStorage = (event) => {
    if (event.key === USER_KEY || event.key === null) listener();
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }

  return () => {
    listeners.delete(listener);

    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
};
