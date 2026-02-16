import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { authenticateToken } from "../middleware/auth.js";
import { ReportsService } from "../services/reportsService.js";

const router = Router();
const reportsService = new ReportsService();

// Get dashboard overview
router.get(
  "/dashboard",
  authenticateToken,
  asyncHandler(async (req, res) => {
    const { timeRange = "7d" } = req.query;
    const dashboard = await reportsService.getDashboardData(
      timeRange as string
    );

    res.json({
      success: true,
      data: dashboard,
    });
  })
);

// Get sentiment analysis report
router.get(
  "/sentiment",
  authenticateToken,
  asyncHandler(async (req, res) => {
    const { timeRange = "30d", groupBy = "day" } = req.query;
    const sentiment = await reportsService.getSentimentReport(
      timeRange as string,
      groupBy as string
    );

    res.json({
      success: true,
      data: sentiment,
    });
  })
);

// Get geographic distribution
router.get(
  "/geographic",
  authenticateToken,
  asyncHandler(async (req, res) => {
    const { timeRange = "30d", limit = 20 } = req.query;
    const geographic = await reportsService.getGeographicReport(
      timeRange as string,
      parseInt(limit as string)
    );

    res.json({
      success: true,
      data: geographic,
    });
  })
);

// Get source analysis
router.get(
  "/sources",
  authenticateToken,
  asyncHandler(async (req, res) => {
    const { timeRange = "30d" } = req.query;
    const sources = await reportsService.getSourceReport(timeRange as string);

    res.json({
      success: true,
      data: sources,
    });
  })
);

// Get topic trends
router.get(
  "/topics",
  authenticateToken,
  asyncHandler(async (req, res) => {
    const { timeRange = "30d" } = req.query;
    const topics = await reportsService.getTopicReport(timeRange as string);

    res.json({
      success: true,
      data: topics,
    });
  })
);

// Get alerts summary
router.get(
  "/alerts",
  authenticateToken,
  asyncHandler(async (req, res) => {
    const { timeRange = "30d" } = req.query;
    const alerts = await reportsService.getAlertsReport(timeRange as string);

    res.json({
      success: true,
      data: alerts,
    });
  })
);

// Export report data
router.post(
  "/export",
  authenticateToken,
  asyncHandler(async (req, res) => {
    const { reportType, timeRange, format = "json" } = req.body;

    if (!reportType) {
      return res.status(400).json({
        success: false,
        error: "Report type is required",
      });
    }

    const exportData = await reportsService.exportReport(
      reportType,
      timeRange,
      format
    );

    res.json({
      success: true,
      data: exportData,
    });
  })
);

export default router;
