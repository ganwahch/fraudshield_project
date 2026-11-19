import mongoose from "mongoose";
import Wallet from "../models/Wallet.js";
import User from "../models/User.js";
import Transaction from "../models/Transaction.js";
import Alert from "../models/Alert.js";
import InvestigationCase from "../models/InvestigationCase.js";
import { asyncHandler } from "../middleware/errorHandler.js";

/** Helper: build last-7-days series from an aggregation result. */
function fillLast7Days(rows) {
  const map = new Map(rows.map((r) => [r._id, r.total]));
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10); // YYYY-MM-DD
    out.push({ date: key, total: map.get(key) || 0 });
  }
  return out;
}

/**
 * GET /api/dashboard/customer
 * KPIs + 7-day spending chart for the logged-in customer.
 */
export const customerDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const wallet = await Wallet.findOne({ user: userId });

  const [sentAgg, receivedAgg, flaggedCount, txCount] = await Promise.all([
    Transaction.aggregate([
      { $match: { owner: userId, type: "transfer_out" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Transaction.aggregate([
      { $match: { owner: userId, type: "transfer_in" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Transaction.countDocuments({ owner: userId, flagged: true }),
    Transaction.countDocuments({ owner: userId }),
  ]);

  // 7-day outgoing spending chart
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 6);
  weekStart.setHours(0, 0, 0, 0);

  const spendRows = await Transaction.aggregate([
    { $match: { owner: userId, type: "transfer_out", createdAt: { $gte: weekStart } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
        total: { $sum: "$amount" },
      },
    },
  ]);

  const recent = await Transaction.find({ owner: userId })
    .sort({ createdAt: -1 })
    .limit(5);

  res.json({
    balance: wallet?.balance ?? 0,
    currency: wallet?.currency ?? "PKR",
    totalSent: sentAgg[0]?.total || 0,
    totalReceived: receivedAgg[0]?.total || 0,
    transactionCount: txCount,
    flaggedCount,
    spendingChart: fillLast7Days(spendRows),
    recent,
  });
});

/**
 * GET /api/dashboard/analyst
 * Queue KPIs + case breakdowns for analysts.
 */
export const analystDashboard = asyncHandler(async (req, res) => {
  const [openCases, inReview, resolved, openAlerts, byPriority, resolvedByMe] =
    await Promise.all([
      InvestigationCase.countDocuments({ status: "open" }),
      InvestigationCase.countDocuments({ status: "in_review" }),
      InvestigationCase.countDocuments({ status: "resolved" }),
      Alert.countDocuments({ status: "open" }),
      InvestigationCase.aggregate([
        { $group: { _id: "$priority", count: { $sum: 1 } } },
      ]),
      InvestigationCase.countDocuments({
        assignedAnalyst: req.user._id,
        status: "resolved",
      }),
    ]);

  const priorityChart = ["high", "medium", "low"].map((p) => ({
    priority: p,
    count: byPriority.find((x) => x._id === p)?.count || 0,
  }));

  const queue = await InvestigationCase.find({ status: { $ne: "resolved" } })
    .populate("customer", "name email")
    .populate("transaction", "amount riskScore")
    .sort({ priority: -1, createdAt: 1 })
    .limit(8);

  res.json({
    openCases,
    inReview,
    resolved,
    openAlerts,
    resolvedByMe,
    priorityChart,
    queue,
  });
});

/**
 * GET /api/dashboard/admin
 * System-wide KPIs + charts for admins.
 */
export const adminDashboard = asyncHandler(async (req, res) => {
  const [usersByRole, walletAgg, txCount, flaggedCount, outcomeAgg] =
    await Promise.all([
      User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
      Wallet.aggregate([
        { $group: { _id: null, totalBalance: { $sum: "$balance" }, count: { $sum: 1 } } },
      ]),
      Transaction.countDocuments(),
      Transaction.countDocuments({ flagged: true }),
      InvestigationCase.aggregate([
        { $group: { _id: "$outcome", count: { $sum: 1 } } },
      ]),
    ]);

  // 7-day transaction volume (all transfers_out)
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 6);
  weekStart.setHours(0, 0, 0, 0);
  const volumeRows = await Transaction.aggregate([
    { $match: { type: "transfer_out", createdAt: { $gte: weekStart } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
        total: { $sum: "$amount" },
      },
    },
  ]);

  const roleChart = ["customer", "analyst", "admin"].map((r) => ({
    role: r,
    count: usersByRole.find((x) => x._id === r)?.count || 0,
  }));

  const outcomeChart = ["pending", "fraud", "legitimate"].map((o) => ({
    outcome: o,
    count: outcomeAgg.find((x) => x._id === o)?.count || 0,
  }));

  res.json({
    totalUsers: roleChart.reduce((s, r) => s + r.count, 0),
    roleChart,
    totalWallets: walletAgg[0]?.count || 0,
    systemBalance: walletAgg[0]?.totalBalance || 0,
    totalTransactions: txCount,
    flaggedTransactions: flaggedCount,
    outcomeChart,
    volumeChart: fillLast7Days(volumeRows),
  });
});
