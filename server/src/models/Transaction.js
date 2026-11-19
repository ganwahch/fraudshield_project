import mongoose from "mongoose";

/**
 * Transaction = one money movement in the ledger.
 * type:
 *   - deposit      : money added to own wallet (simulated top-up)
 *   - transfer_out : money leaving the sender's wallet
 *   - transfer_in  : money arriving in the receiver's wallet
 *
 * For a transfer we create TWO rows (one _out for sender, one _in for receiver)
 * linked by the same `transferGroup` id, so each wallet has its own clean ledger.
 */
const transactionSchema = new mongoose.Schema(
  {
    wallet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Wallet",
      required: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: ["deposit", "transfer_out", "transfer_in"],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    // The other side of the transfer (null for deposits)
    counterpartyUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    counterpartyName: { type: String, default: null },

    balanceAfter: { type: Number, required: true },
    description: { type: String, default: "" },

    // Fraud info
    flagged: { type: Boolean, default: false },
    riskScore: { type: Number, default: 0 },

    status: {
      type: String,
      enum: ["completed", "flagged", "blocked"],
      default: "completed",
    },

    // groups the _out and _in rows of the same transfer
    transferGroup: { type: String, default: null, index: true },
  },
  { timestamps: true }
);

// Helpful indexes for fast filtering on the ledger/dashboards.
transactionSchema.index({ owner: 1, createdAt: -1 });
transactionSchema.index({ flagged: 1, createdAt: -1 });

export default mongoose.model("Transaction", transactionSchema);
