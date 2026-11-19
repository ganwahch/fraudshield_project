import { Router } from "express";
import { body } from "express-validator";
import {
  listCases,
  getCase,
  addNote,
  updateCase,
} from "../controllers/caseController.js";
import { protect } from "../middleware/auth.js";
import { allow } from "../middleware/roles.js";
import { validate } from "../middleware/validate.js";

const router = Router();

router.get("/", protect, allow("analyst", "admin"), listCases);
router.get("/:id", protect, allow("analyst", "admin"), getCase);

router.post(
  "/:id/notes",
  protect,
  allow("analyst", "admin"),
  [body("text").trim().notEmpty().withMessage("Note text required")],
  validate,
  addNote
);

router.patch("/:id", protect, allow("analyst", "admin"), updateCase);

export default router;
