import express from "express";
import upload from "../middleware/upload.js";
import Registration from "../models/Registration.js";
import Counter, { formatRegId } from "../models/Counter.js";

const router = express.Router();

/**
 * Map the uploaded files onto the model's photo fields.
 *
 * The frontend forms are inconsistent about field names:
 *   - Registration.jsx sends  photo1 / photo2 / photo3 / rasiPhoto / amsamPhoto
 *   - GoogleForm(TA).jsx send  photo_0 / photo_1 / photo_2 / rasiChart
 * This handles both. Stored values are relative URLs like "/uploads/123.jpg".
 */
function mapFiles(files = []) {
  const result = {};
  const profilePhotos = [];

  for (const file of files) {
    const field = file.fieldname;
    const url = `/uploads/${file.filename}`;

    if (/^photo[_]?[0-9]+$/i.test(field)) {
      profilePhotos.push(url);
    } else if (/rasi/i.test(field)) {
      result.rasiPhoto = url;
    } else if (/amsam/i.test(field)) {
      result.amsamPhoto = url;
    }
  }

  if (profilePhotos[0]) result.photo1 = profilePhotos[0];
  if (profilePhotos[1]) result.photo2 = profilePhotos[1];
  if (profilePhotos[2]) result.photo3 = profilePhotos[2];

  return result;
}

// Drop empty strings so optional fields stay unset instead of "".
function cleanBody(body) {
  const out = {};
  for (const [key, value] of Object.entries(body)) {
    if (value !== "" && value !== "-Select-" && value !== "Select") {
      out[key] = value;
    }
  }
  return out;
}

// POST /api/register — create a new registration (multipart/form-data).
router.post("/", upload.any(), async (req, res) => {
  try {
    const body = cleanBody(req.body || {});

    // ── Validation (mirrors the old register.php rules) ──────────────
    const errors = [];
    if (!body.name) errors.push("Name is required");
    if (!body.gender) errors.push("Gender is required");
    if (!body.dob) errors.push("Date of Birth is required");
    if (!body.placeBirth) errors.push("Place of Birth is required");
    if (!body.nativity) errors.push("Nativity is required");
    if (!body.motherTongue) errors.push("Mother Tongue is required");
    if (!body.contactNumber) errors.push("Contact Number is required");
    if (body.contactNumber && !/^\d{10}$/.test(body.contactNumber)) {
      errors.push("Enter valid 10-digit phone number");
    }

    if (errors.length) {
      return res.status(400).json({ success: false, message: errors.join(", ") });
    }

    // Sequential, gender-prefixed public id: Male -> M0001, Female -> F0001.
    const seq = await Counter.nextSeq(`regId:${body.gender}`);
    const regId = formatRegId(body.gender, seq);

    const doc = await Registration.create({
      regId,
      ...body,
      ...mapFiles(req.files),
    });

    res.status(201).json({
      success: true,
      message: "Registration successful",
      id: doc._id,
      regId: doc.regId,
    });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ success: false, message: "Server error: " + err.message });
  }
});

export default router;
