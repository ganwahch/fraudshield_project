import mongoose from "mongoose";

/**
 * Wallet = a customer's money account (SIMULATED funds only).
 * One wallet belongs to one user.
 * balance is kept in whole currency units for simplicity.
 */
const walletSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, // one wallet per user
    },
    balance: {
      type: Number,
      default: 0,
      min: 0, // balance can never go negative
    },
    currency: {
      type: String,
      default: "PKR",
    },
    status: {
      type: String,
      enum: ["active", "frozen"],
      default: "active",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Wallet", walletSchema);
