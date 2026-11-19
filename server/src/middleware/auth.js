import { verifyToken } from "../utils/token.js";
import User from "../models/User.js";

/**
 * protect = gate that only lets logged-in users through.
 * It reads the "Authorization: Bearer <token>" header,
 * verifies the JWT, loads the user, and attaches it to req.user.
 */
export async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not authorized, no token" });
    }

    const token = header.split(" ")[1];
    const decoded = verifyToken(token);

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: "User no longer exists" });
    }
    if (user.status === "frozen") {
      return res.status(403).json({ message: "Your account is frozen. Contact admin." });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Not authorized, token failed" });
  }
}
