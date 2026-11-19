/**
 * Seed script — fills the database with demo data.
 * Run with:  npm run seed
 *
 * Creates test accounts for every role, wallets, a ledger of
 * transactions, plus a flagged transfer with an alert + open case
 * so the analyst queue is not empty for the demo.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { connectDB } from "../config/db.js";
import mongoose from "mongoose";

import User from "../models/User.js";
import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";
import Alert from "../models/Alert.js";
import InvestigationCase from "../models/InvestigationCase.js";
import AuditLog from "../models/AuditLog.js";

async function seed() {
  await connectDB();

  console.log("🧹 Clearing old data...");
  await Promise.all([
    User.deleteMany({}),
    Wallet.deleteMany({}),
    Transaction.deleteMany({}),
    Alert.deleteMany({}),
    InvestigationCase.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);

  const hash = async (pw) => bcrypt.hash(pw, 10);

  console.log("👤 Creating users...");
  const [admin, analyst, alice, bob] = await User.create([
    { name: "Admin User", email: "admin@fraudshield.com", passwordHash: await hash("admin123"), role: "admin" },
    { name: "Aisha Analyst", email: "analyst@fraudshield.com", passwordHash: await hash("analyst123"), role: "analyst" },
    { name: "Alice Customer", email: "alice@fraudshield.com", passwordHash: await hash("customer123"), role: "customer" },
    { name: "Bob Customer", email: "bob@fraudshield.com", passwordHash: await hash("customer123"), role: "customer" },
  ]);

  console.log("💰 Creating wallets...");
  const aliceWallet = await Wallet.create({ user: alice._id, balance: 80000 });
  const bobWallet = await Wallet.create({ user: bob._id, balance: 5000 });

  console.log("📒 Creating normal transactions...");
  // A few small, clean transfers Alice -> Bob
  for (let i = 0; i < 3; i++) {
    const amount = 500 + i * 250;
    const group = crypto.randomUUID();
    aliceWallet.balance -= amount;
    bobWallet.balance += amount;
    await Transaction.create({
      wallet: aliceWallet._id, owner: alice._id, type: "transfer_out",
      amount, counterpartyUser: bob._id, counterpartyName: bob.name,
      balanceAfter: aliceWallet.balance, description: "Monthly share", transferGroup: group,
    });
    await Transaction.create({
      wallet: bobWallet._id, owner: bob._id, type: "transfer_in",
      amount, counterpartyUser: alice._id, counterpartyName: alice.name,
      balanceAfter: bobWallet.balance, description: "Monthly share", transferGroup: group,
    });
  }

  console.log("🚩 Creating a FLAGGED transfer + alert + case...");
  // Large transfer that trips the LARGE_AMOUNT rule
  const bigAmount = 60000;
  const group = crypto.randomUUID();
  aliceWallet.balance -= bigAmount;
  bobWallet.balance += bigAmount;

  const flaggedTx = await Transaction.create({
    wallet: aliceWallet._id, owner: alice._id, type: "transfer_out",
    amount: bigAmount, counterpartyUser: bob._id, counterpartyName: bob.name,
    balanceAfter: aliceWallet.balance, description: "Urgent payment",
    flagged: true, riskScore: 40, status: "flagged", transferGroup: group,
  });
  await Transaction.create({
    wallet: bobWallet._id, owner: bob._id, type: "transfer_in",
    amount: bigAmount, counterpartyUser: alice._id, counterpartyName: alice.name,
    balanceAfter: bobWallet.balance, description: "Urgent payment", transferGroup: group,
  });

  const alert = await Alert.create({
    transaction: flaggedTx._id, user: alice._id,
    ruleCode: "LARGE_AMOUNT",
    message: `Large transfer of ${bigAmount} (threshold 50000).`,
    severity: "high",
  });

  await InvestigationCase.create({
    caseNumber: "CASE-1001",
    transaction: flaggedTx._id,
    alerts: [alert._id],
    customer: alice._id,
    priority: "high",
    status: "open",
    outcome: "pending",
  });

  // Persist updated balances
  await aliceWallet.save();
  await bobWallet.save();

  await AuditLog.create({
    actorName: "system", action: "SEED",
    details: "Database seeded with demo data",
  });

  console.log("\n✅ Seed complete! Test accounts:");
  console.table([
    { role: "admin", email: "admin@fraudshield.com", password: "admin123" },
    { role: "analyst", email: "analyst@fraudshield.com", password: "analyst123" },
    { role: "customer", email: "alice@fraudshield.com", password: "customer123" },
    { role: "customer", email: "bob@fraudshield.com", password: "customer123" },
  ]);

  await mongoose.connection.close();
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
