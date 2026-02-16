import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { authenticateToken } from "../middleware/auth.js";
import { db } from "../database/connection.js";

const router = Router();

// Get user's bookmarks
router.get(
  "/",
  authenticateToken,
  asyncHandler(async (req: any, res: any) => {
    const userId = req.user.id; // Fixed: was req.user.userId

    const query = `
      SELECT 
        b.id as bookmark_id,
        b.notes,
        b.created_at as bookmarked_at,
        n.id, n.title, n.description, n.source, n.channel, 
        n.sentiment, n.topic, n.image_url, n.source_url,
        n.location_lat as lat, n.location_lng as lng,
        n.location_name, n.location_city, n.location_country,
        n.published_at, n.engagement_score
      FROM user_bookmarks b
      JOIN news n ON b.news_id = n.id
      WHERE b.user_id = $1
      ORDER BY b.created_at DESC
    `;

    const result = await db.query(query, [userId]);

    const bookmarks = result.rows.map((row) => ({
      bookmarkId: row.bookmark_id,
      notes: row.notes,
      bookmarkedAt: row.bookmarked_at,
      news: {
        id: row.id,
        title: row.title,
        description: row.description,
        source: row.source,
        channel: row.channel,
        sentiment: row.sentiment,
        topic: row.topic,
        imageUrl: row.image_url,
        sourceUrl: row.source_url,
        location:
          row.lat && row.lng
            ? {
                lat: parseFloat(row.lat),
                lng: parseFloat(row.lng),
                name: row.location_name,
                city: row.location_city,
                country: row.location_country,
              }
            : null,
        publishedAt: row.published_at,
        engagementScore: row.engagement_score,
      },
    }));

    res.json({
      success: true,
      data: bookmarks,
    });
  }),
);

// Add bookmark
router.post(
  "/",
  authenticateToken,
  asyncHandler(async (req: any, res: any) => {
    const userId = req.user.id; // Fixed: was req.user.userId
    const { newsId, notes } = req.body;

    if (!newsId) {
      return res.status(400).json({
        success: false,
        error: "newsId is required",
      });
    }

    // Check if news exists
    const newsCheck = await db.query("SELECT id FROM news WHERE id = $1", [
      newsId,
    ]);

    if (newsCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: "News item not found",
      });
    }

    // Insert or update bookmark
    const query = `
      INSERT INTO user_bookmarks (user_id, news_id, notes)
      VALUES ($1, $2, $3)
      ON CONFLICT (user_id, news_id) 
      DO UPDATE SET notes = $3
      RETURNING id, created_at
    `;

    const result = await db.query(query, [userId, newsId, notes || null]);

    res.json({
      success: true,
      data: {
        bookmarkId: result.rows[0].id,
        createdAt: result.rows[0].created_at,
      },
    });
  }),
);

// Remove bookmark
router.delete(
  "/:newsId",
  authenticateToken,
  asyncHandler(async (req: any, res: any) => {
    const userId = req.user.id; // Fixed: was req.user.userId
    const { newsId } = req.params;

    const query = `
      DELETE FROM user_bookmarks 
      WHERE user_id = $1 AND news_id = $2
      RETURNING id
    `;

    const result = await db.query(query, [userId, newsId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: "Bookmark not found",
      });
    }

    res.json({
      success: true,
      message: "Bookmark removed successfully",
    });
  }),
);

// Check if news is bookmarked
router.get(
  "/check/:newsId",
  authenticateToken,
  asyncHandler(async (req: any, res: any) => {
    const userId = req.user.id; // Fixed: was req.user.userId
    const { newsId } = req.params;

    const query = `
      SELECT id, notes, created_at 
      FROM user_bookmarks 
      WHERE user_id = $1 AND news_id = $2
    `;

    const result = await db.query(query, [userId, newsId]);

    res.json({
      success: true,
      data: {
        isBookmarked: result.rows.length > 0,
        bookmark: result.rows[0] || null,
      },
    });
  }),
);

// Save user edit for news
router.post(
  "/edits",
  authenticateToken,
  asyncHandler(async (req: any, res: any) => {
    const userId = req.user.id; // Fixed: was req.user.userId
    const {
      newsId,
      sentiment,
      topic,
      tags,
      keywords,
      locationCity,
      locationCountry,
    } = req.body;

    if (!newsId) {
      return res.status(400).json({
        success: false,
        error: "newsId is required",
      });
    }

    const query = `
      INSERT INTO user_news_edits (
        user_id, news_id, sentiment, topic, tags, keywords, 
        location_city, location_country
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (user_id, news_id) 
      DO UPDATE SET 
        sentiment = $3,
        topic = $4,
        tags = $5,
        keywords = $6,
        location_city = $7,
        location_country = $8,
        updated_at = NOW()
      RETURNING id, created_at, updated_at
    `;

    const result = await db.query(query, [
      userId,
      newsId,
      sentiment || null,
      topic || null,
      tags || [],
      keywords || [],
      locationCity || null,
      locationCountry || null,
    ]);

    res.json({
      success: true,
      data: result.rows[0],
    });
  }),
);

// Get user edit for news
router.get(
  "/edits/:newsId",
  authenticateToken,
  asyncHandler(async (req: any, res: any) => {
    const userId = req.user.id; // Fixed: was req.user.userId
    const { newsId } = req.params;

    const query = `
      SELECT * FROM user_news_edits 
      WHERE user_id = $1 AND news_id = $2
    `;

    const result = await db.query(query, [userId, newsId]);

    res.json({
      success: true,
      data: result.rows[0] || null,
    });
  }),
);

// Delete user edit
router.delete(
  "/edits/:newsId",
  authenticateToken,
  asyncHandler(async (req: any, res: any) => {
    const userId = req.user.id; // Fixed: was req.user.userId
    const { newsId } = req.params;

    const query = `
      DELETE FROM user_news_edits 
      WHERE user_id = $1 AND news_id = $2
      RETURNING id
    `;

    const result = await db.query(query, [userId, newsId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: "Edit not found",
      });
    }

    res.json({
      success: true,
      message: "Edit removed successfully",
    });
  }),
);

export default router;
