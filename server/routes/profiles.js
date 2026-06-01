import express from "express";
import mongoose from "mongoose";
import Registration from "../models/Registration.js";

const router = express.Router();

/**
 * Shape a stored document into the response the React views expect:
 * all camelCase fields, plus a flattened photoPreviews array and a
 * horoscopePreview object. Mirrors shapeProfile() from the old profiles.php.
 */
function shapeProfile(doc) {
  const p = doc.toJSON();

  p.photoPreviews = [p.photo1, p.photo2, p.photo3].filter(Boolean);
  p.horoscopePreview = {
    rasi: p.rasiPhoto || null,
    amsam: p.amsamPhoto || null,
  };

  return p;
}

// Date `years` ago from today (used for age-range filtering on dob).
function yearsAgo(years) {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  return d;
}

// GET /api/profiles/:id — a single profile.
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid id" });
    }

    const doc = await Registration.findById(req.params.id);
    if (!doc) {
      return res.status(404).json({ success: false, message: "Profile not found" });
    }

    res.json({ success: true, profile: shapeProfile(doc) });
  } catch (err) {
    console.error("Profile fetch error:", err);
    res.status(500).json({ success: false, message: "Server error: " + err.message });
  }
});

// GET /api/profiles — list with optional filters + pagination.
router.get("/", async (req, res) => {
  try {
    const q = req.query;
    const filter = {};

    // gender (exact)
    if (q.gender === "Male" || q.gender === "Female") {
      filter.gender = q.gender;
    }

    // caste / sub-caste / mother tongue (exact)
    for (const key of ["caste", "subCaste", "motherTongue"]) {
      if (q[key]) filter[key] = q[key];
    }

    // free-text search on name / nativity / job
    if (q.q) {
      const rx = new RegExp(q.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: rx }, { nativity: rx }, { job: rx }];
    }

    // age range — derived from dob
    if (q.minAge && /^\d+$/.test(q.minAge)) {
      filter.dob = { ...(filter.dob || {}), $lte: yearsAgo(parseInt(q.minAge, 10)) };
    }
    if (q.maxAge && /^\d+$/.test(q.maxAge)) {
      filter.dob = { ...(filter.dob || {}), $gte: yearsAgo(parseInt(q.maxAge, 10) + 1) };
    }

    // pagination — clamp to sane bounds
    const limit = q.limit ? Math.max(1, Math.min(100, parseInt(q.limit, 10) || 24)) : 24;
    const offset = q.offset ? Math.max(0, parseInt(q.offset, 10) || 0) : 0;

    const total = await Registration.countDocuments(filter);
    const docs = await Registration.find(filter)
      .sort({ createdAt: -1 })
      .skip(offset)
      .limit(limit);

    res.json({
      success: true,
      total,
      limit,
      offset,
      profiles: docs.map(shapeProfile),
    });
  } catch (err) {
    console.error("Profiles list error:", err);
    res.status(500).json({ success: false, message: "Server error: " + err.message });
  }
});

export default router;
