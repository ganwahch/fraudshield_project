import InvestigationCase from "../models/InvestigationCase.js";
import Alert from "../models/Alert.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { writeAudit } from "../utils/audit.js";

/**
 * GET /api/cases  (analyst/admin)
 * The investigation queue, with filter + pagination.
 * query: ?status=open&priority=high&page=1&limit=10
 */
export const listCases = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 10);

  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.priority) filter.priority = req.query.priority;
  if (req.query.outcome) filter.outcome = req.query.outcome;

  const total = await InvestigationCase.countDocuments(filter);
  const items = await InvestigationCase.find(filter)
    .populate("customer", "name email")
    .populate("assignedAnalyst", "name email")
    .populate("transaction", "amount type riskScore createdAt")
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

/**
 * GET /api/cases/:id  (analyst/admin)
 * Full case detail including alerts and notes.
 */
export const getCase = asyncHandler(async (req, res) => {
  const c = await InvestigationCase.findById(req.params.id)
    .populate("customer", "name email")
    .populate("assignedAnalyst", "name email")
    .populate("transaction")
    .populate("alerts");
  if (!c) return res.status(404).json({ message: "Case not found" });
  res.json(c);
});

/**
 * POST /api/cases/:id/notes  (analyst/admin)
 * Add an investigation note.
 * body: { text }
 */
export const addNote = asyncHandler(async (req, res) => {
  const text = (req.body.text || "").trim();
  if (!text) return res.status(400).json({ message: "Note text is required" });

  const c = await InvestigationCase.findById(req.params.id);
  if (!c) return res.status(404).json({ message: "Case not found" });

  c.notes.push({ author: req.user._id, authorName: req.user.name, text });

  // First time someone touches it, assign them and move to in_review.
  if (!c.assignedAnalyst) c.assignedAnalyst = req.user._id;
  if (c.status === "open") c.status = "in_review";

  await c.save();

  await writeAudit({
    actor: req.user,
    action: "CASE_NOTE_ADDED",
    details: `${c.caseNumber}: ${text.slice(0, 60)}`,
  });

  res.json(c);
});

/**
 * PATCH /api/cases/:id  (analyst/admin)
 * Update case status / outcome / priority (record the decision).
 * body: { status?, outcome?, priority? }
 */
export const updateCase = asyncHandler(async (req, res) => {
  const { status, outcome, priority } = req.body;
  const update = {};

  if (status) {
    if (!["open", "in_review", "resolved"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    update.status = status;
  }
  if (outcome) {
    if (!["pending", "fraud", "legitimate"].includes(outcome)) {
      return res.status(400).json({ message: "Invalid outcome" });
    }
    update.outcome = outcome;
  }
  if (priority) {
    if (!["low", "medium", "high"].includes(priority)) {
      return res.status(400).json({ message: "Invalid priority" });
    }
    update.priority = priority;
  }

  // Assign the analyst if not yet assigned.
  const existing = await InvestigationCase.findById(req.params.id);
  if (!existing) return res.status(404).json({ message: "Case not found" });
  if (!existing.assignedAnalyst) update.assignedAnalyst = req.user._id;

  const c = await InvestigationCase.findByIdAndUpdate(req.params.id, update, {
    new: true,
  })
    .populate("customer", "name email")
    .populate("assignedAnalyst", "name email")
    .populate("transaction")
    .populate("alerts");

  // If resolved, close any open alerts on this case too.
  if (update.status === "resolved") {
    await Alert.updateMany(
      { _id: { $in: c.alerts.map((a) => a._id) } },
      { status: "resolved" }
    );
  }

  await writeAudit({
    actor: req.user,
    action: "CASE_UPDATED",
    details: `${c.caseNumber}: ${JSON.stringify(update)}`,
    meta: update,
  });

  res.json(c);
});
