import mongoose from "mongoose";

/**
 * Atomic named counters. Used to hand out sequential, gap-free numbers
 * (e.g. per-gender registration IDs) without race conditions: each
 * nextSeq() is a single atomic findOneAndUpdate with $inc.
 */
const counterSchema = new mongoose.Schema({
  _id: { type: String }, // e.g. "regId:Male"
  seq: { type: Number, default: 0 },
});

counterSchema.statics.nextSeq = async function (key) {
  const doc = await this.findByIdAndUpdate(
    key,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return doc.seq;
};

export default mongoose.model("Counter", counterSchema);

/**
 * The public, gender-prefixed registration id: Male -> M0001, Female -> F0001.
 * Kept here so the register route and the backfill script format ids identically.
 */
export function formatRegId(gender, seq) {
  const prefix = gender === "Male" ? "M" : "F";
  return `${prefix}${String(seq).padStart(4, "0")}`;
}
