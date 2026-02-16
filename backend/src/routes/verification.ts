import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { authenticateToken, AuthRequest } from "../middleware/auth.js";
import { VerificationService } from "../services/verificationService.js";

const router = Router();
const verificationService = new VerificationService();

// Get user's verifications
router.get(
  "/",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const { status, limit = 20, offset = 0 } = req.query;

    const filters = {
      status: status as string,
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
    };

    const result = await verificationService.getUserVerifications(
      req.user!.id,
      filters
    );

    res.json({
      success: true,
      data: result.verifications,
      pagination: {
        total: result.total,
        page: Math.floor(filters.offset / filters.limit) + 1,
        limit: filters.limit,
        totalPages: Math.ceil(result.total / filters.limit),
      },
    });
  })
);

// Get single verification
router.get(
  "/:id",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const verification = await verificationService.getVerificationById(
      req.params.id,
      req.user!.id
    );

    if (!verification) {
      return res.status(404).json({
        success: false,
        error: "Verification not found",
      });
    }

    res.json({
      success: true,
      data: verification,
    });
  })
);

// Start new verification
router.post(
  "/",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const { newsUrl, newsTitle } = req.body;

    if (!newsUrl) {
      return res.status(400).json({
        success: false,
        error: "News URL is required",
      });
    }

    const verification = await verificationService.startVerification(
      newsUrl,
      req.user!.id,
      newsTitle
    );

    res.status(201).json({
      success: true,
      data: verification,
    });
  })
);

// Cancel verification
router.post(
  "/:id/cancel",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const verification = await verificationService.cancelVerification(
      req.params.id,
      req.user!.id
    );

    if (!verification) {
      return res.status(404).json({
        success: false,
        error: "Verification not found",
      });
    }

    res.json({
      success: true,
      data: verification,
    });
  })
);

// Get verification statistics
router.get(
  "/stats/overview",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const stats = await verificationService.getVerificationStats();

    res.json({
      success: true,
      data: stats,
    });
  })
);

export default router;
