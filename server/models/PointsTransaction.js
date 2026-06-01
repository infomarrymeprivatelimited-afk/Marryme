import mongoose from "mongoose";

/**
 * A single points ledger entry for a user. Positive `amount` = credit
 * (purchase / admin grant / signup bonus); negative = spend (unlocking a
 * contact). `balanceAfter` snapshots the running balance for easy display.
 */
const pointsTransactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: {
      type: String,
      enum: ["purchase", "spend", "admin_credit", "signup_bonus"],
      required: true,
    },
    amount: { type: Number, required: true },       // +credit / -spend
    balanceAfter: { type: Number, required: true },
    description: { type: String, default: "" },
    profile: { type: mongoose.Schema.Types.ObjectId, ref: "Registration", default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export default mongoose.model("PointsTransaction", pointsTransactionSchema);
