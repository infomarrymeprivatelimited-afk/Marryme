// User authentication helper — username/password accounts.
// Token + basic profile are kept in localStorage. A custom
// "userAuthChanged" event lets the navbar update instantly on
// login / signup / logout without a page reload.

const TOKEN_KEY = "userToken";
const USER_KEY = "userInfo";

export const getUserToken = () => localStorage.getItem(TOKEN_KEY);
export const isUserLoggedIn = () => Boolean(getUserToken());

export function getUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY)) || null;
  } catch {
    return null;
  }
}

function persist(data) {
  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  window.dispatchEvent(new Event("userAuthChanged"));
}

// Create a new account. On success the user is logged in.
export async function registerUser(payload) {
  const res = await fetch("/api/users/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.message || "Sign up failed");
  persist(data);
  return data;
}

// Log in to an existing account.
export async function loginUser(username, password) {
  const res = await fetch("/api/users/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.message || "Login failed");
  persist(data);
  return data;
}

export function logoutUser() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event("userAuthChanged"));
}

// ══════════════════ POINTS SYSTEM ══════════════════

export const CONTACT_COST = 10;

// Save an updated user object and notify the app (navbar, etc.).
function setStoredUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event("userAuthChanged"));
}

// Authenticated fetch with the user's Bearer token. Throws on failure;
// the thrown Error carries `.status` and `.code` for callers to branch on.
async function userAuthFetch(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
      Authorization: `Bearer ${getUserToken()}`,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data.code;
    err.data = data;
    throw err;
  }
  return data;
}

// Current points balance from the stored user (0 if unknown).
export const getPoints = () => getUser()?.points ?? 0;

// Has this user already unlocked the given profile's contact?
export function isProfileUnlocked(profileId) {
  const list = getUser()?.unlockedProfiles || [];
  return list.map(String).includes(String(profileId));
}

// Refresh the stored user (points/unlocks) from the server.
export async function refreshUser() {
  const data = await userAuthFetch("/api/users/me");
  if (data.user) setStoredUser(data.user);
  return data.user;
}

// Mock top-up: add a package of points. amount ∈ {50,100,250,500}.
export async function buyPoints(amount) {
  const data = await userAuthFetch("/api/users/buy-points", {
    method: "POST",
    body: JSON.stringify({ amount }),
  });
  if (data.user) setStoredUser(data.user);
  return data;
}

// Spend points to unlock a contact (re-view is free server-side).
// Returns { success, contact, alreadyUnlocked }. On insufficient points the
// thrown Error has .status === 402 and .code === "INSUFFICIENT_POINTS".
export async function unlockContact(profileId) {
  const data = await userAuthFetch(`/api/users/unlock/${profileId}`, { method: "POST" });
  if (data.user) setStoredUser(data.user);
  return data;
}

// This user's own points ledger.
export async function getMyTransactions() {
  const data = await userAuthFetch("/api/users/transactions");
  return data.transactions || [];
}

// Step 1 of forgot-password: verify identity by username + phone.
// Returns { resetToken } that step 2 must send back.
export async function verifyResetIdentity(username, phone) {
  const res = await fetch("/api/users/forgot-password/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, phone }),
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.message || "Could not verify identity");
  return data.resetToken;
}

// Step 2 of forgot-password: set a new password using the reset token.
export async function resetPassword(resetToken, newPassword) {
  const res = await fetch("/api/users/forgot-password/reset", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ resetToken, newPassword }),
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.message || "Could not reset password");
  return data;
}
