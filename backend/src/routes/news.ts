import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { authenticateToken } from "../middleware/auth.js";
import { NewsService } from "../services/newsService.js";
import { NewsFilters } from "../types/index.js";

const router = Router();
const newsService = new NewsService();

// Get news with filters and pagination
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const filters: NewsFilters = {
      sentiment: req.query.sentiment
        ? ((req.query.sentiment as string).split(",") as any)
        : undefined,
      source: req.query.source
        ? ((req.query.source as string).split(",") as any)
        : undefined,
      topic: req.query.topic
        ? ((req.query.topic as string).split(",") as any)
        : undefined,
      status: req.query.status
        ? ((req.query.status as string).split(",") as any)
        : undefined,
      searchQuery: req.query.search as string,
      dateRange:
        req.query.startDate && req.query.endDate
          ? {
              start: new Date(req.query.startDate as string),
              end: new Date(req.query.endDate as string),
            }
          : undefined,
      bounds: req.query.bounds
        ? JSON.parse(req.query.bounds as string)
        : undefined,
      limit: req.query.limit ? parseInt(req.query.limit as string) : 50,
      offset: req.query.offset ? parseInt(req.query.offset as string) : 0,
    };

    const result = await newsService.getNews(filters);

    res.json({
      success: true,
      data: result.news,
      pagination: {
        total: result.total,
        page: Math.floor((filters.offset || 0) / (filters.limit || 50)) + 1,
        limit: filters.limit || 50,
        totalPages: Math.ceil(result.total / (filters.limit || 50)),
      },
    });
  }),
);

// Get single news item
router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const news = await newsService.getNewsById(req.params.id);

    if (!news) {
      return res.status(404).json({
        success: false,
        error: "News item not found",
      });
    }

    res.json({
      success: true,
      data: news,
    });
  }),
);

// Get news within geographic bounds
router.get(
  "/geo/bounds",
  asyncHandler(async (req, res) => {
    const { north, south, east, west } = req.query;

    if (!north || !south || !east || !west) {
      return res.status(400).json({
        success: false,
        error: "Missing geographic bounds parameters",
      });
    }

    const bounds = {
      north: parseFloat(north as string),
      south: parseFloat(south as string),
      east: parseFloat(east as string),
      west: parseFloat(west as string),
    };

    const news = await newsService.getNewsByBounds(bounds);

    res.json({
      success: true,
      data: news,
    });
  }),
);

// Get news near a point
router.get(
  "/geo/nearby",
  asyncHandler(async (req, res) => {
    const { lat, lng, radius } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        error: "Missing latitude and longitude parameters",
      });
    }

    const location = {
      lat: parseFloat(lat as string),
      lng: parseFloat(lng as string),
    };
    const radiusKm = radius ? parseFloat(radius as string) : 10;

    const news = await newsService.getNewsNearby(location, radiusKm);

    res.json({
      success: true,
      data: news,
    });
  }),
);

// Create news item (protected)
router.post(
  "/",
  authenticateToken,
  asyncHandler(async (req, res) => {
    const newsData = req.body;
    const news = await newsService.createNews(newsData);

    res.status(201).json({
      success: true,
      data: news,
    });
  }),
);

// Update news item (protected)
router.put(
  "/:id",
  authenticateToken,
  asyncHandler(async (req, res) => {
    const newsData = req.body;
    const news = await newsService.updateNews(req.params.id, newsData);

    if (!news) {
      return res.status(404).json({
        success: false,
        error: "News item not found",
      });
    }

    res.json({
      success: true,
      data: news,
    });
  }),
);

// Delete news item (protected)
router.delete(
  "/:id",
  authenticateToken,
  asyncHandler(async (req, res) => {
    const deleted = await newsService.deleteNews(req.params.id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: "News item not found",
      });
    }

    res.json({
      success: true,
      message: "News item deleted successfully",
    });
  }),
);

// Get news statistics
router.get(
  "/stats/overview",
  asyncHandler(async (req, res) => {
    const stats = await newsService.getNewsStats();

    res.json({
      success: true,
      data: stats,
    });
  }),
);

// Get news status statistics
router.get(
  "/stats/status",
  asyncHandler(async (req, res) => {
    const stats = await newsService.getNewsStatusStats();

    res.json({
      success: true,
      data: stats,
    });
  }),
);

// Get reports data
router.get(
  "/stats/reports",
  asyncHandler(async (req, res) => {
    const { ReportsService } = await import("../services/reportsService.js");
    const reportsService = new ReportsService();

    const filters: any = {};

    if (req.query.timeRange) {
      filters.timeRange = req.query.timeRange as string;
    }

    if (req.query.startDate && req.query.endDate) {
      filters.startDate = new Date(req.query.startDate as string);
      filters.endDate = new Date(req.query.endDate as string);
    }

    const data = await reportsService.getReportsData(filters);

    res.json({
      success: true,
      data,
    });
  }),
);

export default router;

// Get analysis queue status
router.get(
  "/analysis/status",
  asyncHandler(async (req, res) => {
    const newsBatchAnalyzer = (await import("../services/newsBatchAnalyzer.js"))
      .default;

    res.json({
      success: true,
      data: {
        queueSize: newsBatchAnalyzer.getQueueSize(),
        message: `${newsBatchAnalyzer.getQueueSize()} news items waiting for analysis`,
      },
    });
  }),
);

// Trigger immediate analysis (protected)
router.post(
  "/analysis/trigger",
  authenticateToken,
  asyncHandler(async (req, res) => {
    const newsBatchAnalyzer = (await import("../services/newsBatchAnalyzer.js"))
      .default;

    await newsBatchAnalyzer.processImmediately();

    res.json({
      success: true,
      message: "Analysis triggered successfully",
    });
  }),
);
