import mongoose from "mongoose";

/**
 * An admin account for the /admin panel. Passwords are stored only as
 * a bcrypt hash — never in plain text.
 */
const adminSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model("Admin", adminSchema);
