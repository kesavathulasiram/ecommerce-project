/**
 * Tests for the browser-side login / token-refresh layer (src/services/api.js, session.js, auth.js).
 * They run in plain Node against a small mock server that behaves like the Spring backend's
 * /api/auth/google, /api/auth/refresh and a protected endpoint. They do NOT contact your real backend.
 *
 * Run:  npm test
 */
import test, { after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

// session.js expects browser storage: provide a tiny in-memory one.
const store = new Map();
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
};

const { default: API, normalizeApiUrl, getErrorMessage, refreshSession } = await import("../src/services/api.js");
const session = await import("../src/services/session.js");
const { signInWithGoogle, logout } = await import("../src/services/auth.js");

/* ------------------------------------------------------------------ mock backend */

let state;

const resetState = () => {
  state = {
    refreshCalls: 0,
    refreshStatus: 200,
    validToken: null,
    seenAuthHeaders: [],
    loginStatus: 200,
    loginCalls: 0,
  };
};

const sendJson = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(body === undefined ? "" : JSON.stringify(body));
};

const server = http.createServer((req, res) => {
  req.resume();

  req.on("end", () => {
    if (req.method === "POST" && req.url === "/api/auth/google") {
      state.loginCalls += 1;

      if (state.loginStatus !== 200) {
        return sendJson(res, 401, { status: 401, message: "Invalid email or password" });
      }

      state.validToken = "login-token";

      return sendJson(res, 200, {
        accessToken: "login-token",
        tokenType: "Bearer",
        expiresIn: 900,
        user: { id: "u1", name: "Asha", email: "asha@example.com", role: "USER", passwordHash: "must-not-be-stored" },
      });
    }

    if (req.method === "POST" && req.url === "/api/auth/refresh") {
      state.refreshCalls += 1;
      const call = state.refreshCalls;

      // A small delay so that concurrent requests really do overlap.
      return setTimeout(() => {
        if (state.refreshStatus !== 200) {
          return sendJson(res, state.refreshStatus, { status: state.refreshStatus, message: "Session expired. Please log in again." });
        }

        state.validToken = `fresh-token-${call}`;

        return sendJson(res, 200, {
          accessToken: state.validToken,
          tokenType: "Bearer",
          expiresIn: 900,
          user: { id: "u1", name: "Asha", email: "asha@example.com", role: "USER" },
        });
      }, 40);
    }

    if (req.method === "POST" && req.url === "/api/auth/logout") {
      return sendJson(res, 204);
    }

    if (req.method === "GET" && req.url === "/api/cart/my") {
      state.seenAuthHeaders.push(req.headers.authorization ?? null);

      if (req.headers.authorization === `Bearer ${state.validToken}`) {
        return sendJson(res, 200, [{ cartId: "c1", productName: "Phone", quantity: 1 }]);
      }

      return sendJson(res, 401, { status: 401, message: "Authentication required" });
    }

    return sendJson(res, 404, { status: 404, message: "Not Found" });
  });
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
API.defaults.baseURL = `http://127.0.0.1:${server.address().port}/api`;

after(() => server.close());

beforeEach(() => {
  resetState();
  session.clearSession();
});

/* ------------------------------------------------------------------ tests */

test("normalizeApiUrl fixes the common VITE_API_URL mistakes", () => {
  assert.equal(normalizeApiUrl(""), "http://localhost:8080/api");
  assert.equal(normalizeApiUrl(undefined), "http://localhost:8080/api");
  assert.equal(normalizeApiUrl("http://localhost:8080"), "http://localhost:8080/api");
  assert.equal(normalizeApiUrl("http://localhost:8080/"), "http://localhost:8080/api");
  assert.equal(normalizeApiUrl("https://shop.onrender.com/api/"), "https://shop.onrender.com/api");
  assert.equal(normalizeApiUrl("  https://shop.onrender.com/api  "), "https://shop.onrender.com/api");
});

test("login keeps the token in memory and only a safe profile in storage", async () => {
  const user = await signInWithGoogle({ credential: "good-token" });

  assert.equal(user.role, "USER");
  assert.equal(session.getAccessToken(), "login-token");

  const stored = JSON.parse(store.get("user"));
  assert.deepEqual(Object.keys(stored).sort(), ["email", "id", "name", "role"]);
  assert.ok(![...store.values()].some((value) => value.includes("login-token")), "token must not be in storage");
  assert.ok(![...store.values()].some((value) => value.includes("must-not-be-stored")));
});

test("requests carry the bearer token", async () => {
  await signInWithGoogle({ credential: "good-token" });

  const response = await API.get("/cart/my");

  assert.equal(response.status, 200);
  assert.deepEqual(state.seenAuthHeaders, ["Bearer login-token"]);
  assert.equal(state.refreshCalls, 0);
});

test("an expired token is refreshed once and the request is retried", async () => {
  await signInWithGoogle({ credential: "good-token" });
  state.validToken = "server-rotated-key"; // the server no longer accepts the old token

  const response = await API.get("/cart/my");

  assert.equal(response.status, 200);
  assert.equal(state.refreshCalls, 1);
  assert.deepEqual(state.seenAuthHeaders, ["Bearer login-token", "Bearer fresh-token-1"]);
  assert.equal(session.getAccessToken(), "fresh-token-1");
});

test("several requests failing at once share ONE refresh", async () => {
  await signInWithGoogle({ credential: "good-token" });
  state.validToken = "server-rotated-key";

  const responses = await Promise.all([API.get("/cart/my"), API.get("/cart/my"), API.get("/cart/my")]);

  assert.ok(responses.every((response) => response.status === 200));
  assert.equal(state.refreshCalls, 1);
});

test("after a page reload (no token in memory) the first 401 restores the session", async () => {
  // Only the remembered profile exists, like right after a browser reload.
  store.set("user", JSON.stringify({ id: "u1", name: "Asha", email: "asha@example.com", role: "USER" }));

  const response = await API.get("/cart/my");

  assert.equal(response.status, 200);
  assert.equal(state.refreshCalls, 1);
  assert.equal(session.getAccessToken(), "fresh-token-1");
});

test("an invalid refresh cookie signs the user out and the caller sees the 401", async () => {
  await signInWithGoogle({ credential: "good-token" });
  state.validToken = "server-rotated-key";
  state.refreshStatus = 401;

  await assert.rejects(API.get("/cart/my"), (error) => error.response?.status === 401);

  assert.equal(session.getUser(), null);
  assert.equal(session.getAccessToken(), null);
});

test("a server error during refresh does NOT sign the user out", async () => {
  await signInWithGoogle({ credential: "good-token" });
  state.validToken = "server-rotated-key";
  state.refreshStatus = 500;

  await assert.rejects(API.get("/cart/my"));

  assert.equal(session.getUser()?.id, "u1");
});

test("a wrong password is reported and never triggers a refresh", async () => {
  state.loginStatus = 401;

  await assert.rejects(signInWithGoogle({ credential: "bad-token" }), (error) => {
    assert.equal(getErrorMessage(error), "Invalid email or password");
    return true;
  });

  assert.equal(state.refreshCalls, 0);
  assert.equal(session.getUser(), null);
});

test("logout clears the session", async () => {
  await signInWithGoogle({ credential: "good-token" });

  await logout();

  assert.equal(session.getUser(), null);
  assert.equal(session.getAccessToken(), null);
});

test("getErrorMessage prefers the server message and explains network failures", () => {
  assert.equal(getErrorMessage({ response: { data: { message: "Only 3 of Phone available" } } }), "Only 3 of Phone available");
  assert.equal(getErrorMessage({ response: { data: {} } }, "fallback text"), "fallback text");
  assert.match(getErrorMessage({ request: {} }), /Cannot reach the server/);
});

test("refreshSession can be called directly", async () => {
  const token = await refreshSession();

  assert.equal(token, "fresh-token-1");
  assert.equal(session.getUser().id, "u1");
});
