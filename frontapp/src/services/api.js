import axios from "axios";
import { clearSession, getAccessToken, setSession } from "./session.js";

const DEFAULT_API_URL = "http://localhost:8080/api";

/**
 * VITE_API_URL should be the backend address INCLUDING "/api", for example
 *   http://localhost:8080/api
 *   https://ecommerce-project-ft9y.onrender.com/api
 * A missing "/api" suffix or a trailing slash is corrected here so a small typo cannot break the app.
 */
export const normalizeApiUrl = (value) => {
  const trimmed = String(value || "").trim().replace(/\/+$/, "");

  if (!trimmed) return DEFAULT_API_URL;

  return trimmed.endsWith("/api") ? trimmed : `${trimmed}/api`;
};

export const API_BASE_URL = normalizeApiUrl(import.meta.env?.VITE_API_URL);

// Render's free plan can take a while to wake a sleeping backend, so the timeout is generous.
const REQUEST_TIMEOUT_MS = 60000;

const API = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // lets the browser send / store the HttpOnly refresh cookie
  timeout: REQUEST_TIMEOUT_MS,
});

// Endpoints that must never trigger a silent token refresh (a wrong password is a real 401).
const AUTH_PATHS = ["/login", "/register", "/auth/google", "/auth/refresh", "/auth/logout"];

const isAuthPath = (url) => AUTH_PATHS.some((path) => String(url || "").startsWith(path));

/* ------------------------------------------------------------------ refresh */

let refreshInFlight = null;

/**
 * Exchanges the HttpOnly refresh cookie for a new access token. Concurrent callers share one request,
 * which matters because the backend rotates the refresh token on every use.
 *
 * The session is only cleared when the server says the refresh token is invalid (401/403). A network
 * error or a sleeping backend must not log the user out.
 */
export const refreshSession = () => {
  if (!refreshInFlight) {
    refreshInFlight = axios
      .post(`${API.defaults.baseURL}/auth/refresh`, null, {
        withCredentials: true,
        timeout: REQUEST_TIMEOUT_MS,
      })
      .then((response) => {
        setSession(response.data);
        return response.data.accessToken;
      })
      .catch((error) => {
        const status = error?.response?.status;

        if (status === 401 || status === 403) {
          clearSession();
        }

        throw error;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }

  return refreshInFlight;
};

/* -------------------------------------------------------------- interceptors */

API.interceptors.request.use((config) => {
  const token = getAccessToken();

  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    if (
      error.response?.status !== 401 ||
      !original ||
      original._retried ||
      isAuthPath(original.url)
    ) {
      return Promise.reject(error);
    }

    original._retried = true;

    try {
      const token = await refreshSession();
      original.headers.Authorization = `Bearer ${token}`;
      return API(original);
    } catch {
      // Could not renew the session: surface the original 401 to the caller.
      return Promise.reject(error);
    }
  }
);

/* ------------------------------------------------------------------ helpers */

/** Best human-readable message for a failed request (uses the backend's { message } body when present). */
export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  const message = error?.response?.data?.message;

  if (typeof message === "string" && message.trim()) {
    return message;
  }

  if (!error?.response) {
    return "Cannot reach the server. Check your internet connection, or wait a moment if the server is waking up.";
  }

  return fallback;
};

export default API;
