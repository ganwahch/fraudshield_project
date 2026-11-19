import jwt from "jsonwebtoken";

/**
 * Creates a signed JWT that proves who the user is.
 * We only put the user id and role inside — never the password.
 */
export function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

export function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}
