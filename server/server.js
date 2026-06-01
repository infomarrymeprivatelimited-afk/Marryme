import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import multer from "multer";

import connectDB from "./config/db.js";
import registerRoute from "./routes/register.js";
import profilesRoute from "./routes/profiles.js";
import adminRoute from "./routes/admin.js";
import usersRoute from "./routes/users.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ───────────────────────────────────────────────────────
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "*" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded photos at /uploads/<filename>.
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ── Routes ───────────────────────────────────────────────────────────
app.get("/api/health", (_req, res) => res.json({ success: true, status: "ok" }));
app.use("/api/register", registerRoute);
app.use("/api/profiles", profilesRoute);
app.use("/api/admin", adminRoute);
app.use("/api/users", usersRoute);

// ── Error handler (catches multer file-size/type errors) ─────────────
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError || /image files/.test(err.message || "")) {
    return res.status(400).json({ success: false, message: err.message });
  }
  console.error("Unhandled error:", err);
  res.status(500).json({ success: false, message: "Server error" });
});

// ── Start ────────────────────────────────────────────────────────────
connectDB().then(() => {
  app.listen(PORT, () => console.log(`✓ API running on http://localhost:${PORT}`));
});
