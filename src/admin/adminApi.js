// API client for the admin panel. The JWT is kept in localStorage and
// attached to every protected request. Vite proxies "/api" to the backend.

const TOKEN_KEY = "adminToken";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const isLoggedIn = () => Boolean(getToken());
export const logout = () => localStorage.removeItem(TOKEN_KEY);

// Log in — stores the token on success.
export async function login(username, password) {
  const res = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.message || "Login failed");
  localStorage.setItem(TOKEN_KEY, data.token);
  return data;
}

// Authenticated fetch — adds the Bearer token, parses JSON, handles 401.
async function authFetch(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
      Authorization: `Bearer ${getToken()}`,
    },
  });

  if (res.status === 401) {
    logout();
    const err = new Error("Session expired — please log in again");
    err.unauthorized = true;
    throw err;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

export const getStats = () => authFetch("/api/admin/stats");

export function getProfiles({ q = "", gender = "", page = 1, limit = 20 } = {}) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (gender) params.set("gender", gender);
  params.set("page", page);
  params.set("limit", limit);
  return authFetch(`/api/admin/profiles?${params.toString()}`);
}

export const getProfile = (id) => authFetch(`/api/admin/profiles/${id}`);

export const updateProfile = (id, data) =>
  authFetch(`/api/admin/profiles/${id}`, { method: "PUT", body: JSON.stringify(data) });

export const deleteProfile = (id) =>
  authFetch(`/api/admin/profiles/${id}`, { method: "DELETE" });

// ── User accounts ──
export function getUsers({ q = "", page = 1, limit = 20 } = {}) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  params.set("page", page);
  params.set("limit", limit);
  return authFetch(`/api/admin/users?${params.toString()}`);
}

export const updateUser = (id, data) =>
  authFetch(`/api/admin/users/${id}`, { method: "PUT", body: JSON.stringify(data) });

export const resetUserPassword = (id, password) =>
  authFetch(`/api/admin/users/${id}/password`, { method: "PUT", body: JSON.stringify({ password }) });

export const deleteUser = (id) =>
  authFetch(`/api/admin/users/${id}`, { method: "DELETE" });

// ── Points management ──
export const addUserPoints = (id, amount, note = "") =>
  authFetch(`/api/admin/users/${id}/points`, { method: "POST", body: JSON.stringify({ amount, note }) });

export const getUserTransactions = (id) =>
  authFetch(`/api/admin/users/${id}/transactions`);
