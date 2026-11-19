import mongoose from "mongoose";

/**
 * InvestigationCase = the work item an Analyst reviews.
 * Created automatically when a transaction gets flagged.
 * Analyst adds notes and records a final outcome.
 */
const noteSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    authorName: { type: String, required: true },
    text: { type: String, required: true },
  },
  { timestamps: true, _id: true }
);

const caseSchema = new mongoose.Schema(
  {
    // Human-friendly case number, e.g. CASE-1001
    caseNumber: { type: String, required: true, unique: true },

    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transaction",
      required: true,
    },
    alerts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Alert" }],

    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignedAnalyst: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    status: {
      type: String,
      enum: ["open", "in_review", "resolved"],
      default: "open",
    },
    outcome: {
      type: String,
      enum: ["pending", "fraud", "legitimate"],
      default: "pending",
    },

    notes: [noteSchema],
  },
  { timestamps: true }
);

export default mongoose.model("InvestigationCase", caseSchema);
