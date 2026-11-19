/**
 * allow(...roles) = gate that only lets specific roles through.
 * Use AFTER `protect`. Example:
 *   router.get("/alerts", protect, allow("analyst", "admin"), handler)
 */
export function allow(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Not authorized" });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Forbidden: requires role [${roles.join(", ")}]`,
      });
    }
    next();
  };
}
