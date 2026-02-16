import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { authenticateToken } from "../middleware/auth.js";
import { db } from "../database/connection.js";

const router = Router();

// Get user's custom topics
router.get(
  "/",
  authenticateToken,
  asyncHandler(async (req: any, res: any) => {
    const userId = req.user.userId;

    const query = `
      SELECT id, name, label, color, created_at
      FROM user_topics
      WHERE user_id = $1
      ORDER BY created_at ASC
    `;

    const result = await db.query(query, [userId]);

    res.json({
      success: true,
      data: result.rows,
    });
  }),
);

// Add custom topic
router.post(
  "/",
  authenticateToken,
  asyncHandler(async (req: any, res: any) => {
    const userId = req.user.userId;
    const { name, label, color } = req.body;

    if (!name || !label) {
      return res.status(400).json({
        success: false,
        error: "name and label are required",
      });
    }

    // Validate name format (lowercase, no spaces)
    const nameRegex = /^[a-z0-9_]+$/;
    if (!nameRegex.test(name)) {
      return res.status(400).json({
        success: false,
        error: "name must be lowercase letters, numbers, and underscores only",
      });
    }

    // Check if topic already exists for this user
    const checkQuery = `
      SELECT id FROM user_topics
      WHERE user_id = $1 AND name = $2
    `;
    const checkResult = await db.query(checkQuery, [userId, name]);

    if (checkResult.rows.length > 0) {
      return res.status(409).json({
        success: false,
        error: "Topic with this name already exists",
      });
    }

    const query = `
      INSERT INTO user_topics (user_id, name, label, color)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, label, color, created_at
    `;

    const result = await db.query(query, [
      userId,
      name,
      label,
      color || "#3b82f6",
    ]);

    res.status(201).json({
      success: true,
      data: result.rows[0],
    });
  }),
);

// Update custom topic
router.put(
  "/:id",
  authenticateToken,
  asyncHandler(async (req: any, res: any) => {
    const userId = req.user.userId;
    const { id } = req.params;
    const { label, color } = req.body;

    if (!label) {
      return res.status(400).json({
        success: false,
        error: "label is required",
      });
    }

    const query = `
      UPDATE user_topics
      SET label = $1, color = $2
      WHERE id = $3 AND user_id = $4
      RETURNING id, name, label, color, created_at
    `;

    const result = await db.query(query, [label, color, id, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: "Topic not found",
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  }),
);

// Delete custom topic
router.delete(
  "/:id",
  authenticateToken,
  asyncHandler(async (req: any, res: any) => {
    const userId = req.user.userId;
    const { id } = req.params;

    const query = `
      DELETE FROM user_topics
      WHERE id = $1 AND user_id = $2
      RETURNING id
    `;

    const result = await db.query(query, [id, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: "Topic not found",
      });
    }

    res.json({
      success: true,
      message: "Topic deleted successfully",
    });
  }),
);

export default router;
