import mongoose from "mongoose";

/**
 * Alert = a single suspicious-activity flag raised by a fraud rule
 * on a specific transaction.
 */
const alertSchema = new mongoose.Schema(
  {
    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transaction",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    ruleCode: { type: String, required: true }, // e.g. "LARGE_AMOUNT"
    message: { type: String, required: true },
    severity: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    status: {
      type: String,
      enum: ["open", "resolved"],
      default: "open",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Alert", alertSchema);
