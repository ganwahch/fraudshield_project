import { Router } from "express";
import { listAlerts, updateAlert } from "../controllers/alertController.js";
import { protect } from "../middleware/auth.js";
import { allow } from "../middleware/roles.js";

const router = Router();

router.get("/", protect, allow("analyst", "admin"), listAlerts);
router.patch("/:id", protect, allow("analyst", "admin"), updateAlert);

export default router;
