import { Router } from "express";
import {
  listUsers,
  setUserStatus,
  listAuditLogs,
} from "../controllers/userController.js";
import { protect } from "../middleware/auth.js";
import { allow } from "../middleware/roles.js";

const router = Router();

router.get("/", protect, allow("admin"), listUsers);
router.get("/audit-logs", protect, allow("admin"), listAuditLogs);
router.patch("/:id/status", protect, allow("admin"), setUserStatus);

export default router;
