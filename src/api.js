// Lightweight client for the Express + MongoDB backend.
// In dev, Vite proxies "/api" and "/uploads" to http://localhost:5000
// (see vite.config.js), so relative URLs work without any base.

// Whole-years age from a date-of-birth value.
export function calcAge(dob) {
  if (!dob) return "";
  const d = new Date(dob);
  if (isNaN(d.getTime())) return "";
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}

// Generated avatar fallback when a profile has no uploaded photo.
function avatar(name, gender) {
  const bg = gender === "Male" ? "1a6ea8" : "c0392b";
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name || "Profile")}&background=${bg}&color=fff&size=280`;
}

/**
 * Convert a backend profile (from /api/profiles) into the flat shape that
 * home.jsx and search.jsx already render. The full backend record is kept
 * on `raw` so the detail page can show every field.
 */
export function mapProfile(p) {
  const photo = p.photoPreviews && p.photoPreviews[0];
  // Prefer the stored gender-prefixed id (M0001 / F0001). Fall back to a
  // derived id only for legacy records created before regId existed.
  const fallbackRegId =
    (p.gender === "Male" ? "M" : "F") + String(p.id || "").slice(-4).toUpperCase();
  return {
    id: p.id,
    regId: p.regId || fallbackRegId,
    name: p.name || "",
    caste: p.caste || "—",
    gender: p.gender || "",
    language: p.motherTongue || "",
    marital: p.maritalStatus || "Single",
    age: calcAge(p.dob),
    phone: p.contactNumber || "",
    photo: photo || avatar(p.name, p.gender),
    raw: p,
  };
}

// Fetch the profile list. Returns an array of mapped profiles.
export async function fetchProfiles({ limit = 100 } = {}) {
  const res = await fetch(`/api/profiles?limit=${limit}`);
  if (!res.ok) throw new Error(`Could not load profiles (${res.status})`);
  const data = await res.json();
  if (!data.success) throw new Error(data.message || "Could not load profiles");
  return (data.profiles || []).map(mapProfile);
}

// Fetch a single profile by id. Returns a mapped profile.
export async function fetchProfile(id) {
  const res = await fetch(`/api/profiles/${id}`);
  if (!res.ok) throw new Error(`Could not load profile (${res.status})`);
  const data = await res.json();
  if (!data.success) throw new Error(data.message || "Profile not found");
  return mapProfile(data.profile);
}

// Fetch a single profile by id as the full backend record — every field
// (dob, family, physical, astrology, photoPreviews, …). Used by the detail page.
export async function fetchFullProfile(id) {
  const res = await fetch(`/api/profiles/${id}`);
  if (!res.ok) throw new Error(`Could not load profile (${res.status})`);
  const data = await res.json();
  if (!data.success) throw new Error(data.message || "Profile not found");
  return data.profile;
}
