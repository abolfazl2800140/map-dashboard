import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { imageProxyService } from "../services/imageProxyService.js";

const router = Router();

// Proxy image request
router.get(
  "/proxy",
  asyncHandler(async (req, res) => {
    const imageUrl = req.query.url as string;

    if (!imageUrl) {
      return res.status(400).json({
        success: false,
        error: "Image URL is required",
      });
    }

    // Try to get cached or download image
    const cachedPath = await imageProxyService.downloadAndCacheImage(imageUrl);

    if (cachedPath) {
      res.json({
        success: true,
        data: {
          cachedUrl: cachedPath,
          originalUrl: imageUrl,
        },
      });
    } else {
      res.status(404).json({
        success: false,
        error: "Failed to fetch image",
      });
    }
  }),
);

// Get cache stats
router.get(
  "/stats",
  asyncHandler(async (req, res) => {
    const stats = imageProxyService.getCacheStats();

    res.json({
      success: true,
      data: stats,
    });
  }),
);

// Clean old cache
router.post(
  "/clean",
  asyncHandler(async (req, res) => {
    await imageProxyService.cleanOldCache();

    res.json({
      success: true,
      message: "Cache cleaned successfully",
    });
  }),
);

export default router;
