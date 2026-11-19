import Wallet from "../models/Wallet.js";
import User from "../models/User.js";
import Transaction from "../models/Transaction.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { writeAudit } from "../utils/audit.js";

/**
 * GET /api/wallet/me
 * Returns the logged-in customer's wallet.
 */
export const getMyWallet = asyncHandler(async (req, res) => {
  let wallet = await Wallet.findOne({ user: req.user._id });
  // Safety: create one if missing (e.g. older accounts)
  if (!wallet) {
    wallet = await Wallet.create({ user: req.user._id, balance: 1000 });
  }
  res.json(wallet);
});

/**
 * POST /api/wallet/deposit
 * Simulated deposit (top-up) into own wallet. No real money involved.
 * body: { amount }
 */
export const deposit = asyncHandler(async (req, res) => {
  const amount = Number(req.body.amount);
  if (!amount || amount <= 0) {
    return res.status(400).json({ message: "Amount must be greater than 0" });
  }

  const wallet = await Wallet.findOne({ user: req.user._id });
  if (!wallet) return res.status(404).json({ message: "Wallet not found" });
  if (wallet.status === "frozen") {
    return res.status(403).json({ message: "Wallet is frozen" });
  }

  // Atomic increment so concurrent deposits can't lose money.
  const updated = await Wallet.findOneAndUpdate(
    { _id: wallet._id },
    { $inc: { balance: amount } },
    { new: true }
  );

  await Transaction.create({
    wallet: updated._id,
    owner: req.user._id,
    type: "deposit",
    amount,
    balanceAfter: updated.balance,
    description: "Simulated deposit",
    status: "completed",
  });

  await writeAudit({
    actor: req.user,
    action: "DEPOSIT",
    details: `Deposited ${amount}`,
    meta: { amount },
  });

  res.json(updated);
});

/**
 * GET /api/wallet  (admin only)
 * Lists all wallets with owner info.
 */
export const listWallets = asyncHandler(async (req, res) => {
  const wallets = await Wallet.find()
    .populate("user", "name email role status")
    .sort({ createdAt: -1 });
  res.json(wallets);
});

/**
 * PATCH /api/wallet/:id/status  (admin only)
 * Freeze or unfreeze a wallet (account control).
 * body: { status: "active" | "frozen" }
 */
export const setWalletStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!["active", "frozen"].includes(status)) {
    return res.status(400).json({ message: "status must be active or frozen" });
  }

  const wallet = await Wallet.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true }
  ).populate("user", "name email");
  if (!wallet) return res.status(404).json({ message: "Wallet not found" });

  // Also freeze/unfreeze the owning user so they can't log in / act.
  await User.findByIdAndUpdate(wallet.user._id, { status });

  await writeAudit({
    actor: req.user,
    action: status === "frozen" ? "WALLET_FROZEN" : "WALLET_UNFROZEN",
    details: `Wallet ${wallet._id} set to ${status}`,
    meta: { walletId: wallet._id, status },
  });

  res.json(wallet);
});
