// Every call to the server goes through this file. It replaces src/firebase.js.
//
// Paths are relative, never absolute. In development Vite proxies /api and
// /subscribe to the Express process; in the demo the same process serves both
// the built client and the API, so the same relative path works unchanged.
// That is what defect D3 was about — a hard-coded http://localhost:8888 that
// was baked into the production bundle and dead in any deployment.
import { getToken, clearSession } from "./auth.js";

async function request(path, { method = "GET", body, auth = false } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";

  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  // An expired or invalid token means the stored session is worthless. Drop it
  // rather than leaving the app in a state where it believes it is signed in
  // and every request quietly fails.
  if (res.status === 401 && auth) {
    clearSession();
    const expired = new Error(
      "Your session has expired. Please log in again."
    );
    expired.status = 401;
    expired.sessionExpired = true;
    throw expired;
  }

  if (res.status === 204) return null;

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const error = new Error(data.error || `Request failed (${res.status})`);
    error.status = res.status;
    throw error;
  }

  return data;
}

export const api = {
  // --- authentication -----------------------------------------------------
  signup: (details) =>
    request("/api/auth/signup", { method: "POST", body: details }),

  login: (email, password) =>
    request("/api/auth/login", { method: "POST", body: { email, password } }),

  // Used on page load to restore a session. The Firebase version had no
  // equivalent, which is why a refresh logged you out (D12).
  me: () => request("/api/auth/me", { auth: true }),

  // --- posts --------------------------------------------------------------
  // articles and questions share one endpoint, discriminated by postType,
  // exactly as they shared one Firestore collection.
  listPosts: ({ postType, tag, limit } = {}) => {
    const params = new URLSearchParams();
    if (postType) params.set("postType", postType);
    if (tag) params.set("tag", tag);
    if (limit) params.set("limit", String(limit));

    const query = params.toString();
    return request(`/api/posts${query ? `?${query}` : ""}`);
  },

  getPost: (id) => request(`/api/posts/${encodeURIComponent(id)}`),

  createPost: (post) =>
    request("/api/posts", { method: "POST", body: post, auth: true }),

  deletePost: (id) =>
    request(`/api/posts/${encodeURIComponent(id)}`, {
      method: "DELETE",
      auth: true,
    }),

  // --- users --------------------------------------------------------------
  // Requires an administrator. The old client fetched this list before anyone
  // had signed in and rendered every user's name and email (D1).
  listUsers: () => request("/api/users", { auth: true }),

  deleteUser: (id) =>
    request(`/api/users/${encodeURIComponent(id)}`, {
      method: "DELETE",
      auth: true,
    }),

  grantPremium: () =>
    request("/api/users/me/premium", { method: "POST", auth: true }),

  // Returns { mode: "live", url } to redirect to Stripe, or { mode: "demo",
  // request, successPath } describing the call a keyed server would have made.
  // The client sends nothing about the price — the server owns it (D5).
  checkout: () => request("/api/checkout", { method: "POST", auth: true }),

  // Real community and personal counts for the dashboard. Replaces the
  // hardcoded numbers that were defect D14.
  stats: () => request("/api/stats", { auth: true }),

  // --- everything else ----------------------------------------------------
  // Which integrations have keys. Booleans only — never a key.
  config: () => request("/api/config"),

  subscribe: (details) =>
    request("/subscribe", { method: "POST", body: details }),
};
