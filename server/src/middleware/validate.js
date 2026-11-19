import { validationResult } from "express-validator";

/**
 * Runs after express-validator rules.
 * If any field failed validation, send 400 with the messages.
 */
export function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: "Validation failed",
      errors: errors.array().map((e) => ({ field: e.path, msg: e.msg })),
    });
  }
  next();
}
