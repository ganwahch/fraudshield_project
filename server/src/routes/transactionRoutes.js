import { Router } from "express";
import { body } from "express-validator";
import {
  createTransfer,
  getMyTransactions,
  listAllTransactions,
} from "../controllers/transactionController.js";
import { protect } from "../middleware/auth.js";
import { allow } from "../middleware/roles.js";
import { validate } from "../middleware/validate.js";

const router = Router();

// Customer creates a transfer
router.post(
  "/transfers",
  protect,
  allow("customer"),
  [
    body("toEmail").isEmail().withMessage("Valid recipient email required"),
    body("amount").isFloat({ gt: 0 }).withMessage("Amount must be > 0"),
  ],
  validate,
  createTransfer
);

// My own ledger
router.get("/transactions/me", protect, getMyTransactions);

// All transactions (analyst/admin)
router.get(
  "/transactions",
  protect,
  allow("analyst", "admin"),
  listAllTransactions
);

export default router;
