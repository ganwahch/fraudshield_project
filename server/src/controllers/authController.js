import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Wallet from "../models/Wallet.js";
import { signToken } from "../utils/token.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { writeAudit } from "../utils/audit.js";

/**
 * POST /api/auth/register
 * Creates a user. If they are a customer, we also create their wallet
 * with some starting demo funds so they can try transfers right away.
 */
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) {
    return res.status(400).json({ message: "Email already registered" });
  }

  // Only allow self-registration as customer or analyst.
  // Admin accounts are created via seed only (safer).
  const safeRole = ["customer", "analyst"].includes(role) ? role : "customer";

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash, role: safeRole });

  if (user.role === "customer") {
    await Wallet.create({ user: user._id, balance: 1000 });
  }

  await writeAudit({ actor: user, action: "USER_REGISTERED", details: user.email });

  const token = signToken(user);
  res.status(201).json({ user, token });
});

/**
 * POST /api/auth/login
 * Checks email + password, returns a JWT.
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  if (user.status === "frozen") {
    return res.status(403).json({ message: "Account frozen. Contact admin." });
  }

  await writeAudit({ actor: user, action: "USER_LOGIN", details: user.email });

  const token = signToken(user);
  res.json({ user, token });
});

/**
 * GET /api/auth/me
 * Returns the currently logged-in user (used by the frontend on refresh).
 */
export const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});
