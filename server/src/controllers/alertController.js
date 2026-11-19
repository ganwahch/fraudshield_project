import Alert from "../models/Alert.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { writeAudit } from "../utils/audit.js";

/**
 * GET /api/alerts  (analyst/admin)
 * List suspicious-activity alerts, newest first.
 * query: ?status=open&severity=high
 */
export const listAlerts = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.severity) filter.severity = req.query.severity;

  const alerts = await Alert.find(filter)
    .populate("user", "name email")
    .populate("transaction", "amount type createdAt")
    .sort({ createdAt: -1 });

  res.json(alerts);
});

/**
 * PATCH /api/alerts/:id  (analyst/admin)
 * Mark an alert as resolved (or reopen).
 * body: { status: "open" | "resolved" }
 */
export const updateAlert = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!["open", "resolved"].includes(status)) {
    return res.status(400).json({ message: "status must be open or resolved" });
  }

  const alert = await Alert.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true }
  );
  if (!alert) return res.status(404).json({ message: "Alert not found" });

  await writeAudit({
    actor: req.user,
    action: "ALERT_UPDATED",
    details: `Alert ${alert._id} -> ${status}`,
  });

  res.json(alert);
});
