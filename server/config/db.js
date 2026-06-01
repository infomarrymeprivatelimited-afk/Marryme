import mongoose from "mongoose";

/**
 * Connect to MongoDB Atlas using the MONGODB_URI from the environment.
 * Exits the process on failure so the server never runs without a database.
 */
export default async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.error("✗ MONGODB_URI is not set. Copy server/.env.example to server/.env and fill it in.");
    process.exit(1);
  }

  try {
    await mongoose.connect(uri);
    console.log("✓ MongoDB connected");
  } catch (err) {
    console.error("✗ MongoDB connection failed:", err.message);
    process.exit(1);
  }
}
