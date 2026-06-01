/**
 * Create (or update the password of) an admin account.
 *
 * Usage:
 *   node scripts/createAdmin.js <username> <password>
 *
 * Example:
 *   node scripts/createAdmin.js admin myStrongPass123
 */
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Admin from "../models/Admin.js";

const [, , usernameArg, passwordArg] = process.argv;

if (!usernameArg || !passwordArg) {
  console.error("Usage: node scripts/createAdmin.js <username> <password>");
  process.exit(1);
}

const username = usernameArg.trim().toLowerCase();

async function run() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("✗ MONGODB_URI is not set in server/.env");
    process.exit(1);
  }

  await mongoose.connect(uri);
  const passwordHash = await bcrypt.hash(passwordArg, 10);

  const existing = await Admin.findOne({ username });
  if (existing) {
    existing.passwordHash = passwordHash;
    await existing.save();
    console.log(`✓ Password updated for existing admin "${username}"`);
  } else {
    await Admin.create({ username, passwordHash });
    console.log(`✓ Admin "${username}" created`);
  }

  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error("✗ Failed:", err.message);
  process.exit(1);
});
