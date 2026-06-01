import express from "express";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Registration from "../models/Registration.js";
import PointsTransaction from "../models/PointsTransaction.js";
import { JWT_SECRET, requireUser } from "../middleware/auth.js";

const router = express.Router();

// Cost (in points) to unlock one profile's contact details.
const CONTACT_COST = 10;
// Starting balance granted to a brand-new account.
const SIGNUP_BONUS = 20;

// Sign a 7-day token marked with role "user".
const signToken = (user) =>
  jwt.sign({ id: user._id, username: user.username, role: "user" }, JWT_SECRET, {
    expiresIn: "7d",
  });

// Shape a user document for client responses (never expose the hash).
const publicUser = (user) => ({
  id: user._id,
  username: user.username,
  name: user.name,
  phone: user.phone,
  points: user.points ?? 0,
  unlockedProfiles: (user.unlockedProfiles || []).map((p) => String(p)),
});

// ── POST /api/users/register ──────────────────────────────────────────
router.post("/register", async (req, res) => {
  try {
    const username = String(req.body?.username || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const name = String(req.body?.name || "").trim();
    const phone = String(req.body?.phone || "").trim();
    const countryCode = String(req.body?.countryCode || "+91");
    const createdFor = String(req.body?.createdFor || "");

    const errors = [];
    if (username.length < 3) errors.push("Username must be at least 3 characters");
    if (password.length < 6) errors.push("Password must be at least 6 characters");
    if (!name) errors.push("Name is required");
    if (errors.length) {
      return res.status(400).json({ success: false, message: errors.join(", ") });
    }

    if (await User.findOne({ username })) {
      return res.status(409).json({ success: false, message: "Username already taken" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      username, passwordHash, name, phone, countryCode, createdFor,
      points: SIGNUP_BONUS,
    });

    // Record the welcome bonus in the ledger.
    await PointsTransaction.create({
      user: user._id, type: "signup_bonus", amount: SIGNUP_BONUS,
      balanceAfter: user.points, description: "Welcome bonus",
    });

    res.status(201).json({ success: true, token: signToken(user), user: publicUser(user) });
  } catch (err) {
    console.error("User register error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ── POST /api/users/login ─────────────────────────────────────────────
router.post("/login", async (req, res) => {
  try {
    const username = String(req.body?.username || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    const user = await User.findOne({ username });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ success: false, message: "Invalid username or password" });
    }

    res.json({ success: true, token: signToken(user), user: publicUser(user) });
  } catch (err) {
    console.error("User login error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ── GET /api/users/me ── confirm a token is still valid ───────────────
router.get("/me", requireUser, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  res.json({ success: true, user: publicUser(user) });
});

// ══════════════════ POINTS SYSTEM ══════════════════

// Available top-up packages (mock — no real payment).
const PACKAGES = { 50: 50, 100: 100, 250: 250, 500: 500 };

// ── POST /api/users/buy-points ── mock instant top-up ─────────────────
// Body: { amount } where amount is one of the package sizes.
router.post("/buy-points", requireUser, async (req, res) => {
  try {
    const amount = parseInt(req.body?.amount, 10);
    if (!PACKAGES[amount]) {
      return res.status(400).json({
        success: false,
        message: `Invalid package. Choose one of: ${Object.keys(PACKAGES).join(", ")} points`,
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    user.points = (user.points ?? 0) + amount;
    await user.save();

    await PointsTransaction.create({
      user: user._id, type: "purchase", amount,
      balanceAfter: user.points, description: `Purchased ${amount} points`,
    });

    res.json({ success: true, message: `${amount} points added`, user: publicUser(user) });
  } catch (err) {
    console.error("Buy points error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ── POST /api/users/unlock/:profileId ── spend points to view a contact ─
// First unlock costs CONTACT_COST; re-viewing an already-unlocked profile
// is free. Returns the full contact details on success.
router.post("/unlock/:profileId", requireUser, async (req, res) => {
  try {
    const { profileId } = req.params;
    if (!mongoose.isValidObjectId(profileId)) {
      return res.status(400).json({ success: false, message: "Invalid profile id" });
    }

    const [user, profile] = await Promise.all([
      User.findById(req.user.id),
      Registration.findById(profileId),
    ]);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    if (!profile) return res.status(404).json({ success: false, message: "Profile not found" });

    const contact = {
      contactNumber: profile.contactNumber || "",
      contactPerson: profile.contactPerson || "",
      permanentAddress: profile.permanentAddress || "",
      presentAddress: profile.presentAddress || "",
    };

    // Already unlocked → return contact for free.
    const already = (user.unlockedProfiles || []).some((p) => String(p) === String(profileId));
    if (already) {
      return res.json({ success: true, alreadyUnlocked: true, contact, user: publicUser(user) });
    }

    // Not enough points → 402 Payment Required.
    if ((user.points ?? 0) < CONTACT_COST) {
      return res.status(402).json({
        success: false,
        code: "INSUFFICIENT_POINTS",
        message: `You need ${CONTACT_COST} points to view this contact. Please top up.`,
        points: user.points ?? 0,
        cost: CONTACT_COST,
      });
    }

    // Deduct, record the unlock, and log the transaction.
    user.points -= CONTACT_COST;
    user.unlockedProfiles.push(profile._id);
    await user.save();

    await PointsTransaction.create({
      user: user._id, type: "spend", amount: -CONTACT_COST,
      balanceAfter: user.points, profile: profile._id,
      description: `Unlocked contact: ${profile.name || profileId}`,
    });

    res.json({ success: true, alreadyUnlocked: false, contact, cost: CONTACT_COST, user: publicUser(user) });
  } catch (err) {
    console.error("Unlock contact error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ── GET /api/users/transactions ── this user's own points ledger ──────
router.get("/transactions", requireUser, async (req, res) => {
  try {
    const txns = await PointsTransaction.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, transactions: txns });
  } catch (err) {
    console.error("User transactions error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// Compare two phone numbers ignoring spaces, dashes and country-code prefix.
const normalizePhone = (p) => String(p || "").replace(/\D/g, "").replace(/^0+/, "").slice(-10);

// ── POST /api/users/forgot-password/verify ────────────────────────────
// Body: { username, phone } — if they match a user, returns a 10-min
// reset token the client uses to call /reset.
router.post("/forgot-password/verify", async (req, res) => {
  try {
    const username = String(req.body?.username || "").trim().toLowerCase();
    const phone = normalizePhone(req.body?.phone);
    if (!username || !phone) {
      return res.status(400).json({ success: false, message: "Username and phone are required" });
    }

    const user = await User.findOne({ username });
    if (!user || normalizePhone(user.phone) !== phone) {
      return res.status(404).json({ success: false, message: "No account matches that username and phone" });
    }

    const resetToken = jwt.sign({ id: user._id, role: "reset" }, JWT_SECRET, { expiresIn: "10m" });
    res.json({ success: true, resetToken });
  } catch (err) {
    console.error("Forgot-password verify error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ── POST /api/users/forgot-password/reset ─────────────────────────────
// Body: { resetToken, newPassword } — sets the new password.
router.post("/forgot-password/reset", async (req, res) => {
  try {
    const resetToken = String(req.body?.resetToken || "");
    const newPassword = String(req.body?.newPassword || "");
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
    }

    let payload;
    try {
      payload = jwt.verify(resetToken, JWT_SECRET);
    } catch {
      return res.status(401).json({ success: false, message: "Reset link expired — please try again" });
    }
    if (payload.role !== "reset") {
      return res.status(403).json({ success: false, message: "Invalid reset token" });
    }

    const user = await User.findById(payload.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ success: true, message: "Password updated — you can now log in" });
  } catch (err) {
    console.error("Forgot-password reset error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

export default router;
