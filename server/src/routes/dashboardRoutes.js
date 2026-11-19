import { Router } from "express";
import {
  customerDashboard,
  analystDashboard,
  adminDashboard,
} from "../controllers/dashboardController.js";
import { protect } from "../middleware/auth.js";
import { allow } from "../middleware/roles.js";

const router = Router();

router.get("/customer", protect, allow("customer"), customerDashboard);
router.get("/analyst", protect, allow("analyst", "admin"), analystDashboard);
router.get("/admin", protect, allow("admin"), adminDashboard);

export default router;
