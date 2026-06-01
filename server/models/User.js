import mongoose from "mongoose";

/**
 * A site user account. Created from the home-page signup modal.
 * Passwords are stored only as a bcrypt hash.
 */
const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, default: "" },
    countryCode: { type: String, default: "+91" },
    createdFor: { type: String, default: "" }, // Myself / Daughter / Son ...
    // ── Points system ──
    points: { type: Number, default: 20 },     // free starting balance
    unlockedProfiles: [{ type: mongoose.Schema.Types.ObjectId, ref: "Registration" }], // contacts already paid for (re-view free)
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
      },
    },
  }
);

export default mongoose.model("User", userSchema);
