import AuditLog from "../models/AuditLog.js";

/**
 * Small helper to write an entry into the audit trail.
 * Never throws — logging failure must not break the main action.
 */
export async function writeAudit({ actor, action, details = "", meta = {} }) {
  try {
    await AuditLog.create({
      actor: actor?._id || null,
      actorName: actor?.name || "system",
      action,
      details,
      meta,
    });
  } catch (err) {
    console.error("⚠️  Audit log failed:", err.message);
  }
}
