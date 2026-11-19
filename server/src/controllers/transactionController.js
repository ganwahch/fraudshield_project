import crypto from "crypto";
import User from "../models/User.js";
import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";
import Alert from "../models/Alert.js";
import InvestigationCase from "../models/InvestigationCase.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { evaluateFraudRules } from "../utils/fraudRules.js";
import { writeAudit } from "../utils/audit.js";

/**
 * POST /api/transfers
 * The core workflow:
 *   1. Validate + load sender/recipient wallets
 *   2. Atomically move the funds (no overdraft, no touching others' wallets)
 *   3. Run fraud rules
 *   4. If flagged -> create Alerts + an InvestigationCase for analysts
 *
 * body: { toEmail, amount, description }
 */
export const createTransfer = asyncHandler(async (req, res) => {
  const amount = Number(req.body.amount);
  const toEmail = (req.body.toEmail || "").toLowerCase().trim();
  const description = (req.body.description || "").trim();

  if (!amount || amount <= 0) {
    return res.status(400).json({ message: "Amount must be greater than 0" });
  }
  if (!toEmail) {
    return res.status(400).json({ message: "Recipient email is required" });
  }

  // Recipient must exist and not be me.
  const recipient = await User.findOne({ email: toEmail });
  if (!recipient) {
    return res.status(404).json({ message: "Recipient not found" });
  }
  if (recipient._id.equals(req.user._id)) {
    return res.status(400).json({ message: "You cannot transfer to yourself" });
  }

  const recipientWallet = await Wallet.findOne({ user: recipient._id });
  if (!recipientWallet || recipientWallet.status === "frozen") {
    return res.status(400).json({ message: "Recipient wallet unavailable" });
  }

  const senderWallet = await Wallet.findOne({ user: req.user._id });
  if (!senderWallet) return res.status(404).json({ message: "Wallet not found" });
  if (senderWallet.status === "frozen") {
    return res.status(403).json({ message: "Your wallet is frozen" });
  }

  // --- ATOMIC DEBIT ---
  // Only succeeds if the wallet is active AND has enough balance.
  // This single operation prevents overdraft and race conditions.
  const debited = await Wallet.findOneAndUpdate(
    { _id: senderWallet._id, status: "active", balance: { $gte: amount } },
    { $inc: { balance: -amount } },
    { new: true }
  );
  if (!debited) {
    return res.status(400).json({ message: "Insufficient balance" });
  }

  // --- CREDIT RECIPIENT ---
  const credited = await Wallet.findOneAndUpdate(
    { _id: recipientWallet._id },
    { $inc: { balance: amount } },
    { new: true }
  );

  // --- FRAUD RULES ---
  const { flags, riskScore, flagged } = await evaluateFraudRules({
    sender: req.user,
    amount,
    accountCreatedAt: req.user.createdAt,
  });

  const transferGroup = crypto.randomUUID();

  // Ledger row for the SENDER (transfer_out)
  const outTx = await Transaction.create({
    wallet: debited._id,
    owner: req.user._id,
    type: "transfer_out",
    amount,
    counterpartyUser: recipient._id,
    counterpartyName: recipient.name,
    balanceAfter: debited.balance,
    description,
    flagged,
    riskScore,
    status: flagged ? "flagged" : "completed",
    transferGroup,
  });

  // Ledger row for the RECIPIENT (transfer_in)
  await Transaction.create({
    wallet: credited._id,
    owner: recipient._id,
    type: "transfer_in",
    amount,
    counterpartyUser: req.user._id,
    counterpartyName: req.user.name,
    balanceAfter: credited.balance,
    description,
    status: "completed",
    transferGroup,
  });

  await writeAudit({
    actor: req.user,
    action: "TRANSFER_CREATED",
    details: `${amount} to ${recipient.email}${flagged ? " (FLAGGED)" : ""}`,
    meta: { amount, to: recipient.email, flagged, riskScore },
  });

  // --- IF FLAGGED: raise alerts + open an investigation case ---
  let investigationCase = null;
  if (flagged) {
    const alertDocs = await Alert.insertMany(
      flags.map((f) => ({
        transaction: outTx._id,
        user: req.user._id,
        ruleCode: f.ruleCode,
        message: f.message,
        severity: f.severity,
      }))
    );

    const count = await InvestigationCase.countDocuments();
    const caseNumber = `CASE-${1001 + count}`;
    const priority = riskScore >= 50 ? "high" : riskScore >= 25 ? "medium" : "low";

    investigationCase = await InvestigationCase.create({
      caseNumber,
      transaction: outTx._id,
      alerts: alertDocs.map((a) => a._id),
      customer: req.user._id,
      priority,
      status: "open",
      outcome: "pending",
    });

    await writeAudit({
      actor: req.user,
      action: "CASE_OPENED",
      details: `${caseNumber} (risk ${riskScore})`,
      meta: { caseNumber, transactionId: outTx._id },
    });
  }

  res.status(201).json({
    message: flagged
      ? "Transfer completed but flagged for review."
      : "Transfer completed successfully.",
    transaction: outTx,
    newBalance: debited.balance,
    flagged,
    riskScore,
    flags,
    case: investigationCase,
  });
});

/**
 * GET /api/transactions/me
 * The logged-in user's own ledger, with search + filter + pagination.
 * query: ?page=1&limit=10&type=transfer_out&flagged=true&q=text
 */
export const getMyTransactions = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 10);

  const filter = { owner: req.user._id };
  if (req.query.type) filter.type = req.query.type;
  if (req.query.flagged === "true") filter.flagged = true;
  if (req.query.q) {
    filter.$or = [
      { description: { $regex: req.query.q, $options: "i" } },
      { counterpartyName: { $regex: req.query.q, $options: "i" } },
    ];
  }

  const total = await Transaction.countDocuments(filter);
  const items = await Transaction.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

/**
 * GET /api/transactions  (analyst/admin)
 * All transactions across the system with the same filtering.
 */
export const listAllTransactions = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 10);

  const filter = {};
  if (req.query.type) filter.type = req.query.type;
  if (req.query.flagged === "true") filter.flagged = true;
  if (req.query.q) {
    filter.$or = [
      { description: { $regex: req.query.q, $options: "i" } },
      { counterpartyName: { $regex: req.query.q, $options: "i" } },
    ];
  }

  const total = await Transaction.countDocuments(filter);
  const items = await Transaction.find(filter)
    .populate("owner", "name email")
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});
