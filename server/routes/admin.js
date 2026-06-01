import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

import Admin from "../models/Admin.js";
import Registration from "../models/Registration.js";
import User from "../models/User.js";
import PointsTransaction from "../models/PointsTransaction.js";
import { requireAdmin, JWT_SECRET } from "../middleware/auth.js";

const router = express.Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.join(__dirname, "..", "uploads");

// ── POST /api/admin/login ─────────────────────────────────────────────
router.post("/login", async (req, res) => {
  try {
    const username = String(req.body?.username || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!username || !password) {
      return res.status(400).json({ success: false, message: "Username and password are required" });
    }

    const admin = await Admin.findOne({ username });
    if (!admin || !(await bcrypt.compare(password, admin.passwordHash))) {
      return res.status(401).json({ success: false, message: "Invalid username or password" });
    }

    const token = jwt.sign({ id: admin._id, username: admin.username, role: "admin" }, JWT_SECRET, {
      expiresIn: "7d",
    });
    res.json({ success: true, token, username: admin.username });
  } catch (err) {
    console.error("Admin login error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ── GET /api/admin/me ── confirm a token is still valid ───────────────
router.get("/me", requireAdmin, (req, res) => {
  res.json({ success: true, admin: { username: req.admin.username } });
});

// Everything below requires a valid admin token.
router.use(requireAdmin);

// ── GET /api/admin/stats ── dashboard counts ──────────────────────────
router.get("/stats", async (_req, res) => {
  try {
    const now = Date.now();
    const since = (days) => new Date(now - days * 24 * 60 * 60 * 1000);

    const [total, male, female, last7, last30] = await Promise.all([
      Registration.countDocuments(),
      Registration.countDocuments({ gender: "Male" }),
      Registration.countDocuments({ gender: "Female" }),
      Registration.countDocuments({ createdAt: { $gte: since(7) } }),
      Registration.countDocuments({ createdAt: { $gte: since(30) } }),
    ]);

    res.json({ success: true, stats: { total, male, female, last7, last30 } });
  } catch (err) {
    console.error("Admin stats error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ── GET /api/admin/profiles ── searchable, paginated list ─────────────
router.get("/profiles", async (req, res) => {
  try {
    const q = req.query;
    const filter = {};

    if (q.gender === "Male" || q.gender === "Female") filter.gender = q.gender;

    if (q.q) {
      const rx = new RegExp(String(q.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: rx }, { contactNumber: rx }, { nativity: rx }, { job: rx }];
    }

    const limit = Math.max(1, Math.min(100, parseInt(q.limit, 10) || 20));
    const page = Math.max(1, parseInt(q.page, 10) || 1);

    const total = await Registration.countDocuments(filter);
    const profiles = await Registration.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({ success: true, total, page, limit, pages: Math.ceil(total / limit), profiles });
  } catch (err) {
    console.error("Admin profiles error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ── GET /api/admin/profiles/:id ── single profile ─────────────────────
router.get("/profiles/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid id" });
    }
    const profile = await Registration.findById(req.params.id);
    if (!profile) return res.status(404).json({ success: false, message: "Profile not found" });
    res.json({ success: true, profile });
  } catch (err) {
    console.error("Admin get profile error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ── PUT /api/admin/profiles/:id ── update fields ──────────────────────
router.put("/profiles/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid id" });
    }

    // Never let immutable / system fields be overwritten.
    const updates = { ...req.body };
    delete updates._id;
    delete updates.id;
    delete updates.createdAt;
    delete updates.updatedAt;
    delete updates.__v;

    const profile = await Registration.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!profile) return res.status(404).json({ success: false, message: "Profile not found" });

    res.json({ success: true, message: "Profile updated", profile });
  } catch (err) {
    console.error("Admin update profile error:", err);
    res.status(500).json({ success: false, message: "Could not update: " + err.message });
  }
});

// ── DELETE /api/admin/profiles/:id ── remove profile + its photos ─────
router.delete("/profiles/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid id" });
    }
    const profile = await Registration.findByIdAndDelete(req.params.id);
    if (!profile) return res.status(404).json({ success: false, message: "Profile not found" });

    // Best-effort cleanup of uploaded photo files.
    for (const field of ["photo1", "photo2", "photo3", "rasiPhoto", "amsamPhoto"]) {
      const rel = profile[field];
      if (rel) {
        const filePath = path.join(uploadDir, path.basename(rel));
        fs.promises.unlink(filePath).catch(() => { /* file already gone */ });
      }
    }

    res.json({ success: true, message: "Profile deleted" });
  } catch (err) {
    console.error("Admin delete profile error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ══════════════ USER ACCOUNT MANAGEMENT ══════════════

// ── GET /api/admin/users ── searchable, paginated list ────────────────
router.get("/users", async (req, res) => {
  try {
    const q = req.query;
    const filter = {};

    if (q.q) {
      const rx = new RegExp(String(q.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ username: rx }, { name: rx }, { phone: rx }];
    }

    const limit = Math.max(1, Math.min(100, parseInt(q.limit, 10) || 20));
    const page = Math.max(1, parseInt(q.page, 10) || 1);

    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({ success: true, total, page, limit, pages: Math.ceil(total / limit), users });
  } catch (err) {
    console.error("Admin users error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ── PUT /api/admin/users/:id ── edit a user's details ─────────────────
router.put("/users/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid id" });
    }

    const updates = {};
    for (const field of ["name", "phone", "countryCode", "createdFor", "username"]) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }
    if (updates.username) {
      updates.username = String(updates.username).trim().toLowerCase();
      const clash = await User.findOne({ username: updates.username, _id: { $ne: req.params.id } });
      if (clash) return res.status(409).json({ success: false, message: "Username already taken" });
    }

    const user = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).select("-passwordHash");
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    res.json({ success: true, message: "User updated", user });
  } catch (err) {
    console.error("Admin update user error:", err);
    res.status(500).json({ success: false, message: "Could not update: " + err.message });
  }
});

// ── PUT /api/admin/users/:id/password ── reset a user's password ──────
router.put("/users/:id/password", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid id" });
    }
    const password = String(req.body?.password || "");
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.findByIdAndUpdate(req.params.id, { passwordHash });
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    res.json({ success: true, message: "Password reset" });
  } catch (err) {
    console.error("Admin reset password error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ── DELETE /api/admin/users/:id ───────────────────────────────────────
router.delete("/users/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid id" });
    }
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    res.json({ success: true, message: "User deleted" });
  } catch (err) {
    console.error("Admin delete user error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ══════════════ POINTS MANAGEMENT (admin) ══════════════

// ── POST /api/admin/users/:id/points ── credit (or debit) a user's points ─
// Body: { amount, note }. Positive amount credits, negative debits.
router.post("/users/:id/points", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid id" });
    }
    const amount = parseInt(req.body?.amount, 10);
    if (!Number.isInteger(amount) || amount === 0) {
      return res.status(400).json({ success: false, message: "Amount must be a non-zero whole number" });
    }
    const note = String(req.body?.note || "").trim();

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    const newBalance = (user.points ?? 0) + amount;
    if (newBalance < 0) {
      return res.status(400).json({ success: false, message: "Adjustment would make the balance negative" });
    }
    user.points = newBalance;
    await user.save();

    await PointsTransaction.create({
      user: user._id,
      type: "admin_credit",
      amount,
      balanceAfter: user.points,
      description: note || `Admin ${amount >= 0 ? "credited" : "debited"} ${Math.abs(amount)} points`,
    });

    res.json({ success: true, message: "Points updated", points: user.points });
  } catch (err) {
    console.error("Admin points adjust error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ── GET /api/admin/users/:id/transactions ── a user's points ledger ───
router.get("/users/:id/transactions", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid id" });
    }
    const transactions = await PointsTransaction.find({ user: req.params.id })
      .sort({ createdAt: -1 })
      .limit(200);
    res.json({ success: true, transactions });
  } catch (err) {
    console.error("Admin user transactions error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

export default router;
