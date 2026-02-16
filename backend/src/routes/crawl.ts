import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { authenticateToken, requireRole } from "../middleware/auth.js";
import { CrawlService } from "../services/crawlService.js";

const router = Router();
const crawlService = new CrawlService();

// Get all crawl sources (admin only)
router.get(
  "/sources",
  authenticateToken,
  requireRole(["admin"]),
  asyncHandler(async (req, res) => {
    const sources = await crawlService.getCrawlSources();

    res.json({
      success: true,
      data: sources,
    });
  })
);

// Create new crawl source (admin only)
router.post(
  "/sources",
  authenticateToken,
  requireRole(["admin"]),
  asyncHandler(async (req, res) => {
    const source = await crawlService.createCrawlSource(req.body);

    res.status(201).json({
      success: true,
      data: source,
    });
  })
);

// Update crawl source (admin only)
router.put(
  "/sources/:id",
  authenticateToken,
  requireRole(["admin"]),
  asyncHandler(async (req, res) => {
    const source = await crawlService.updateCrawlSource(
      req.params.id,
      req.body
    );

    if (!source) {
      return res.status(404).json({
        success: false,
        error: "Crawl source not found",
      });
    }

    res.json({
      success: true,
      data: source,
    });
  })
);

// Delete crawl source (admin only)
router.delete(
  "/sources/:id",
  authenticateToken,
  requireRole(["admin"]),
  asyncHandler(async (req, res) => {
    const deleted = await crawlService.deleteCrawlSource(req.params.id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: "Crawl source not found",
      });
    }

    res.json({
      success: true,
      message: "Crawl source deleted successfully",
    });
  })
);

// Start crawling (admin only)
router.post(
  "/start",
  authenticateToken,
  requireRole(["admin"]),
  asyncHandler(async (req, res) => {
    await crawlService.startCrawling();

    res.json({
      success: true,
      message: "Crawling started successfully",
    });
  })
);

// Stop crawling (admin only)
router.post(
  "/stop",
  authenticateToken,
  requireRole(["admin"]),
  asyncHandler(async (req, res) => {
    await crawlService.stopCrawling();

    res.json({
      success: true,
      message: "Crawling stopped successfully",
    });
  })
);

// Get crawling status
router.get(
  "/status",
  authenticateToken,
  asyncHandler(async (req, res) => {
    const status = await crawlService.getCrawlingStatus();

    res.json({
      success: true,
      data: status,
    });
  })
);

// Manual crawl trigger (admin only)
router.post(
  "/trigger",
  authenticateToken,
  requireRole(["admin"]),
  asyncHandler(async (req, res) => {
    const { sourceId } = req.body;
    const result = await crawlService.triggerManualCrawl(sourceId);

    res.json({
      success: true,
      data: result,
    });
  })
);

export default router;
