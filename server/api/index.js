import "dotenv/config";
import mongoose from "mongoose";
import app from "../src/app.js";

/**
 * Serverless entry point for Vercel.
 *
 * On Vercel we do NOT call app.listen(). Instead every HTTP request runs this
 * handler. We cache the MongoDB connection on the global object so that it is
 * reused across invocations (serverless functions may stay warm) instead of
 * opening a new connection on every request.
 */
let cached = global.__fraudshieldMongoose;
if (!cached) {
  cached = global.__fraudshieldMongoose = { conn: null, promise: null };
}

async function connectDB() {
  if (cached.conn) return cached.conn;

  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is missing in environment variables");

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri).then((m) => m);
  }
  cached.conn = await cached.promise;
  return cached.conn;
}

export default async function handler(req, res) {
  try {
    await connectDB();
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    res.status(500).json({ message: "Database connection failed" });
    return;
  }
  return app(req, res);
}
