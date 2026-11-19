import mongoose from "mongoose";

/**
 * AuditLog = a permanent trail of important actions
 * (login, transfer, case decision, freeze account, etc).
 * This gives the "clear audit trail" the project asks for.
 */
const auditLogSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    actorName: { type: String, default: "system" },
    action: { type: String, required: true }, // e.g. "TRANSFER_CREATED"
    details: { type: String, default: "" },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export default mongoose.model("AuditLog", auditLogSchema);
