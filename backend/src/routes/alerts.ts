import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { authenticateToken, AuthRequest } from "../middleware/auth.js";
import { AlertsService } from "../services/alertsService.js";

const router = Router();
const alertsService = new AlertsService();

// Get all alerts
router.get(
  "/",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const { severity, type, isActive, limit = 50, offset = 0 } = req.query;

    const filters = {
      severity: severity ? (severity as string).split(",") : undefined,
      type: type ? (type as string).split(",") : undefined,
      isActive: isActive !== undefined ? isActive === "true" : undefined,
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
    };

    const result = await alertsService.getAlerts(filters);

    res.json({
      success: true,
      data: result.alerts,
      pagination: {
        total: result.total,
        page: Math.floor(filters.offset / filters.limit) + 1,
        limit: filters.limit,
        totalPages: Math.ceil(result.total / filters.limit),
      },
    });
  })
);

// Get single alert
router.get(
  "/:id",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const alert = await alertsService.getAlertById(req.params.id);

    if (!alert) {
      return res.status(404).json({
        success: false,
        error: "Alert not found",
      });
    }

    res.json({
      success: true,
      data: alert,
    });
  })
);

// Create new alert
router.post(
  "/",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const alert = await alertsService.createAlert(req.body);

    res.status(201).json({
      success: true,
      data: alert,
    });
  })
);

// Update alert
router.put(
  "/:id",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const alert = await alertsService.updateAlert(req.params.id, req.body);

    if (!alert) {
      return res.status(404).json({
        success: false,
        error: "Alert not found",
      });
    }

    res.json({
      success: true,
      data: alert,
    });
  })
);

// Acknowledge alert
router.post(
  "/:id/acknowledge",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const alert = await alertsService.acknowledgeAlert(
      req.params.id,
      req.user!.id
    );

    if (!alert) {
      return res.status(404).json({
        success: false,
        error: "Alert not found",
      });
    }

    res.json({
      success: true,
      data: alert,
    });
  })
);

// Delete alert
router.delete(
  "/:id",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const deleted = await alertsService.deleteAlert(req.params.id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: "Alert not found",
      });
    }

    res.json({
      success: true,
      message: "Alert deleted successfully",
    });
  })
);

// Get alert statistics
router.get(
  "/stats/overview",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const stats = await alertsService.getAlertStats();

    res.json({
      success: true,
      data: stats,
    });
  })
);

export default router;
