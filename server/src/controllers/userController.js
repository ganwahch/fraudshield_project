import User from "../models/User.js";
import Wallet from "../models/Wallet.js";
import AuditLog from "../models/AuditLog.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { writeAudit } from "../utils/audit.js";

/**
 * GET /api/users  (admin)
 * List all users with search + role filter + pagination.
 */
export const listUsers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 10);

  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.q) {
    filter.$or = [
      { name: { $regex: req.query.q, $options: "i" } },
      { email: { $regex: req.query.q, $options: "i" } },
    ];
  }

  const total = await User.countDocuments(filter);
  const items = await User.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

/**
 * PATCH /api/users/:id/status  (admin)
 * Freeze / activate a user account.
 * body: { status: "active" | "frozen" }
 */
export const setUserStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!["active", "frozen"].includes(status)) {
    return res.status(400).json({ message: "status must be active or frozen" });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true }
  );
  if (!user) return res.status(404).json({ message: "User not found" });

  // Keep the wallet in sync.
  await Wallet.findOneAndUpdate({ user: user._id }, { status });

  await writeAudit({
    actor: req.user,
    action: status === "frozen" ? "USER_FROZEN" : "USER_ACTIVATED",
    details: user.email,
  });

  res.json(user);
});

/**
 * GET /api/users/audit-logs  (admin)
 * Recent audit trail entries.
 */
export const listAuditLogs = asyncHandler(async (req, res) => {
  const logs = await AuditLog.find()
    .sort({ createdAt: -1 })
    .limit(50);
  res.json(logs);
});
