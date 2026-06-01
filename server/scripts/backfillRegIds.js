/**
 * Assign gender-prefixed, sequential registration ids to ALL existing
 * profiles: Male -> M0001, M0002, ... and Female -> F0001, F0002, ...
 * ordered by creation time (oldest first). Also seeds the per-gender
 * Counter so future registrations continue the sequence.
 *
 * Usage:
 *   node scripts/backfillRegIds.js          # apply changes
 *   node scripts/backfillRegIds.js --dry    # preview only, no writes
 */
import "dotenv/config";
import mongoose from "mongoose";
import Registration from "../models/Registration.js";
import Counter, { formatRegId } from "../models/Counter.js";

const DRY = process.argv.includes("--dry");

async function run() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("✗ MONGODB_URI is not set in server/.env");
    process.exit(1);
  }
  await mongoose.connect(uri);

  let grandTotal = 0;

  for (const gender of ["Male", "Female"]) {
    const docs = await Registration.find({ gender }).sort({ createdAt: 1, _id: 1 });

    for (let i = 0; i < docs.length; i++) {
      const seq = i + 1;
      const regId = formatRegId(gender, seq);
      const doc = docs[i];
      if (doc.regId === regId) continue; // already correct
      console.log(`${DRY ? "[dry] " : ""}${gender}: ${doc.name || "(no name)"} -> ${regId}`);
      if (!DRY) {
        doc.regId = regId;
        await doc.save();
      }
    }

    if (!DRY) {
      // Point the counter at the highest number used so the next insert is +1.
      await Counter.findByIdAndUpdate(
        `regId:${gender}`,
        { seq: docs.length },
        { upsert: true }
      );
    }
    console.log(`✓ ${gender}: ${docs.length} profiles${DRY ? " (dry run)" : ` numbered, counter set to ${docs.length}`}`);
    grandTotal += docs.length;
  }

  // Report any profiles whose gender isn't Male/Female (left untouched).
  const other = await Registration.countDocuments({ gender: { $nin: ["Male", "Female"] } });
  if (other) console.warn(`⚠ ${other} profile(s) have a gender other than Male/Female and were skipped.`);

  console.log(`\n${DRY ? "Would update" : "Updated"} ${grandTotal} profile(s) total.`);
  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error("✗ Backfill failed:", err.message);
  process.exit(1);
});
