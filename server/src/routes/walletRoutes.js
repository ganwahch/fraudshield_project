import { Router } from "express";
import {
  getMyWallet,
  deposit,
  listWallets,
  setWalletStatus,
} from "../controllers/walletController.js";
import { protect } from "../middleware/auth.js";
import { allow } from "../middleware/roles.js";

const router = Router();

router.get("/me", protect, getMyWallet);
router.post("/deposit", protect, allow("customer"), deposit);

// Admin account controls
router.get("/", protect, allow("admin"), listWallets);
router.patch("/:id/status", protect, allow("admin"), setWalletStatus);

export default router;
