import Transaction from "../models/Transaction.js";

/**
 * Rule-based fraud detection engine.
 *
 * Given a transfer that is about to happen, it checks several rules
 * against the sender's recent history and returns a list of flags.
 * Each flag has: ruleCode, message, severity, score.
 *
 * This is intentionally simple and readable — no AI required
 * (AI summaries are a BONUS, not needed to pass).
 */
export async function evaluateFraudRules({ sender, amount, accountCreatedAt }) {
  const flags = [];

  const LARGE = Number(process.env.FRAUD_LARGE_AMOUNT || 50000);
  const VEL_COUNT = Number(process.env.FRAUD_VELOCITY_COUNT || 5);
  const VEL_WINDOW = Number(process.env.FRAUD_VELOCITY_WINDOW_SEC || 60);
  const HOURLY = Number(process.env.FRAUD_HOURLY_TOTAL || 100000);

  // --- Rule 1: Single large transfer ---
  if (amount >= LARGE) {
    flags.push({
      ruleCode: "LARGE_AMOUNT",
      message: `Large transfer of ${amount} (threshold ${LARGE}).`,
      severity: "high",
      score: 40,
    });
  }

  // --- Rule 2: Velocity (too many transfers in a short window) ---
  const windowStart = new Date(Date.now() - VEL_WINDOW * 1000);
  const recentCount = await Transaction.countDocuments({
    owner: sender._id,
    type: "transfer_out",
    createdAt: { $gte: windowStart },
  });
  if (recentCount + 1 > VEL_COUNT) {
    flags.push({
      ruleCode: "VELOCITY",
      message: `${recentCount + 1} transfers within ${VEL_WINDOW}s (limit ${VEL_COUNT}).`,
      severity: "medium",
      score: 25,
    });
  }

  // --- Rule 3: High cumulative amount in last hour ---
  const hourStart = new Date(Date.now() - 60 * 60 * 1000);
  const hourAgg = await Transaction.aggregate([
    {
      $match: {
        owner: sender._id,
        type: "transfer_out",
        createdAt: { $gte: hourStart },
      },
    },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);
  const hourTotal = (hourAgg[0]?.total || 0) + amount;
  if (hourTotal >= HOURLY) {
    flags.push({
      ruleCode: "HOURLY_TOTAL",
      message: `Hourly outgoing total ${hourTotal} crossed limit ${HOURLY}.`,
      severity: "high",
      score: 35,
    });
  }

  // --- Rule 4: New account making a sizeable transfer ---
  const ONE_DAY = 24 * 60 * 60 * 1000;
  const accountAge = Date.now() - new Date(accountCreatedAt).getTime();
  if (accountAge < ONE_DAY && amount >= LARGE / 2) {
    flags.push({
      ruleCode: "NEW_ACCOUNT_LARGE",
      message: `New account (<24h) sending a large amount ${amount}.`,
      severity: "medium",
      score: 20,
    });
  }

  const riskScore = flags.reduce((sum, f) => sum + f.score, 0);
  return { flags, riskScore, flagged: flags.length > 0 };
}
