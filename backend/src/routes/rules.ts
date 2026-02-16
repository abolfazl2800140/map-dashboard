import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { authenticateToken, AuthRequest } from "../middleware/auth.js";
import { RulesService } from "../services/rulesService.js";

const router = Router();
const rulesService = new RulesService();

// Get all rules
router.get(
  "/",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const rules = await rulesService.getRules(req.user!.id);

    res.json({
      success: true,
      data: rules,
    });
  })
);

// Get single rule
router.get(
  "/:id",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const rule = await rulesService.getRuleById(req.params.id, req.user!.id);

    if (!rule) {
      return res.status(404).json({
        success: false,
        error: "Rule not found",
      });
    }

    res.json({
      success: true,
      data: rule,
    });
  })
);

// Create new rule
router.post(
  "/",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const ruleData = { ...req.body, createdBy: req.user!.id };
    const rule = await rulesService.createRule(ruleData);

    res.status(201).json({
      success: true,
      data: rule,
    });
  })
);

// Update rule
router.put(
  "/:id",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const rule = await rulesService.updateRule(
      req.params.id,
      req.body,
      req.user!.id
    );

    if (!rule) {
      return res.status(404).json({
        success: false,
        error: "Rule not found",
      });
    }

    res.json({
      success: true,
      data: rule,
    });
  })
);

// Delete rule
router.delete(
  "/:id",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const deleted = await rulesService.deleteRule(req.params.id, req.user!.id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: "Rule not found",
      });
    }

    res.json({
      success: true,
      message: "Rule deleted successfully",
    });
  })
);

// Test rule against news
router.post(
  "/:id/test",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const { limit = 10 } = req.query;
    const matches = await rulesService.testRule(
      req.params.id,
      parseInt(limit as string)
    );

    res.json({
      success: true,
      data: matches,
    });
  })
);

export default router;
