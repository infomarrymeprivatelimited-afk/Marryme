import mongoose from "mongoose";

/**
 * One matrimony registration. Field names are camelCase — the exact shape
 * the React forms already send and the React views already consume, so no
 * snake_case <-> camelCase mapping is needed (unlike the old PHP/MySQL API).
 */
const registrationSchema = new mongoose.Schema(
  {
    // Public registration id, gender-prefixed and sequential:
    // Male -> M0001, Female -> F0001. Assigned on creation (see routes/register.js).
    regId: { type: String, unique: true, sparse: true, index: true },

    // ── Personal Details ─────────────────────────────────────────────
    name: { type: String, required: true, trim: true },
    gender: { type: String, required: true },
    dob: { type: Date, required: true },
    birthHour: String,
    birthMin: String,
    birthAmPm: String,
    placeBirth: { type: String, required: true, trim: true },
    nativity: { type: String, required: true, trim: true },
    motherTongue: { type: String, required: true },
    maritalStatus: String,

    // ── Family Details ───────────────────────────────────────────────
    fatherName: String,
    fatherAlive: String,
    fatherJob: String,
    motherName: String,
    motherAlive: String,
    motherJob: String,
    sibMarriedEB: String,
    sibMarriedYB: String,
    sibMarriedES: String,
    sibMarriedYS: String,
    sibUnmarriedEB: String,
    sibUnmarriedYB: String,
    sibUnmarriedES: String,
    sibUnmarriedYS: String,
    others: String,

    // ── Physical Attributes ──────────────────────────────────────────
    height: String,
    weight: String,
    bloodGroup: String,
    diet: String,
    disability: String,
    complexion: String,

    // ── Education & Occupation ───────────────────────────────────────
    qualification: String,
    job: String,
    placeJob: String,
    incomeMonth: String,

    // ── Partner Expectation ──────────────────────────────────────────
    partnerQualification: String,
    partnerJob: String,
    partnerJobRequirement: String,
    partnerIncomeMonth: String,
    partnerAgeFrom: String,
    partnerAgeTo: String,
    partnerDiet: String,
    partnerHoroscopeRequired: String,
    partnerMaritalStatus: String,
    partnerCaste: String,
    partnerSubCaste: String,
    partnerOtherRequirement: String,

    // ── Astrology ────────────────────────────────────────────────────
    caste: String,
    subCaste: String,
    gothram: String,
    star: String,
    raasi: String,
    padam: String,
    laknam: String,

    // ── Communication Details ────────────────────────────────────────
    permanentAddress: String,
    presentAddress: String,
    contactPerson: String,
    contactNumber: { type: String, required: true },

    // ── Photos (relative URLs, e.g. /uploads/abc.jpg) ────────────────
    photo1: String,
    photo2: String,
    photo3: String,
    rasiPhoto: String,
    amsamPhoto: String,
  },
  {
    timestamps: true, // adds createdAt + updatedAt
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export default mongoose.model("Registration", registrationSchema);
