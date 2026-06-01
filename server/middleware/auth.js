import jwt from "jsonwebtoken";

// Shared secret for signing/verifying JWTs.
export const JWT_SECRET = process.env.JWT_SECRET || "dev-insecure-secret-change-me";

// Extract + verify the Bearer token; returns the decoded payload or null.
function decode(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

/**
 * Middleware — allow only requests carrying a valid ADMIN token.
 * Admin and user tokens share a secret, so the `role` claim is what
 * actually keeps a user token out of the admin endpoints.
 */
export function requireAdmin(req, res, next) {
  const payload = decode(req);
  if (!payload) {
    return res.status(401).json({ success: false, message: "Not authenticated" });
  }
  if (payload.role !== "admin") {
    return res.status(403).json({ success: false, message: "Admin access required" });
  }
  req.admin = payload;
  next();
}

// Middleware — allow only requests carrying a valid USER token.
export function requireUser(req, res, next) {
  const payload = decode(req);
  if (!payload) {
    return res.status(401).json({ success: false, message: "Not authenticated" });
  }
  if (payload.role !== "user") {
    return res.status(403).json({ success: false, message: "User access required" });
  }
  req.user = payload;
  next();
}
