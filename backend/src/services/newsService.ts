import { db } from "../database/connection.js";
import { NewsItem, NewsFilters, Sentiment, Location } from "../types/index.js";
import { logger } from "../utils/logger.js";
import SentimentAnalyzer from "sentiment";

const sentiment = new SentimentAnalyzer();

export class NewsService {
  async getNews(filters: NewsFilters) {
    let query = `
      SELECT 
        id, title, description, content, source, channel, original_id,
        sentiment, topic, image_url, cached_image_url, source_url,
        location_lng as lng, location_lat as lat,
        location_name, location_city, location_country,
        published_at, crawled_at, engagement_score, keywords, metadata, is_verified,
        status, analysis_attempts, last_error, analyzed_at
      FROM news 
      WHERE 1=1
    `;

    const params: any[] = [];
    let paramIndex = 1;

    // Apply filters
    if (filters.sentiment && filters.sentiment.length > 0) {
      query += ` AND sentiment = ANY($${paramIndex})`;
      params.push(filters.sentiment);
      paramIndex++;
    }

    if (filters.source && filters.source.length > 0) {
      query += ` AND source = ANY($${paramIndex})`;
      params.push(filters.source);
      paramIndex++;
    }

    if (filters.topic && filters.topic.length > 0) {
      query += ` AND topic = ANY($${paramIndex})`;
      params.push(filters.topic);
      paramIndex++;
    }

    if (filters.status && filters.status.length > 0) {
      query += ` AND status = ANY($${paramIndex})`;
      params.push(filters.status);
      paramIndex++;
    }

    if (filters.searchQuery) {
      query += ` AND (title ILIKE $${paramIndex} OR description ILIKE $${paramIndex} OR $${paramIndex} = ANY(keywords))`;
      params.push(`%${filters.searchQuery}%`);
      paramIndex++;
    }

    if (filters.dateRange) {
      query += ` AND published_at BETWEEN $${paramIndex} AND $${
        paramIndex + 1
      }`;
      params.push(filters.dateRange.start, filters.dateRange.end);
      paramIndex += 2;
    }

    if (filters.bounds) {
      query += ` AND location_lng BETWEEN $${paramIndex} AND $${
        paramIndex + 1
      }`;
      query += ` AND location_lat BETWEEN $${paramIndex + 2} AND $${
        paramIndex + 3
      }`;
      params.push(
        filters.bounds.west,
        filters.bounds.east,
        filters.bounds.south,
        filters.bounds.north,
      );
      paramIndex += 4;
    }

    // Count total
    const countQuery = query.replace(
      /SELECT[\s\S]*?FROM/,
      "SELECT COUNT(*) FROM",
    );
    const countResult = await db.query(countQuery, params);
    const countValue = countResult.rows[0]?.count;
    const total = countValue ? parseInt(countValue.toString()) : 0;

    // Add ordering and pagination
    query += ` ORDER BY published_at DESC`;

    if (filters.limit) {
      query += ` LIMIT $${paramIndex}`;
      params.push(filters.limit);
      paramIndex++;
    }

    if (filters.offset) {
      query += ` OFFSET $${paramIndex}`;
      params.push(filters.offset);
      paramIndex++;
    }

    const result = await db.query(query, params);
    const news = result.rows.map(this.mapRowToNewsItem);

    return { news, total };
  }

  async getNewsById(id: string): Promise<NewsItem | null> {
    const query = `
      SELECT 
        id, title, description, content, source, channel, original_id,
        sentiment, topic, image_url, source_url,
        location_lng as lng, location_lat as lat,
        location_name, location_city, location_country,
        published_at, crawled_at, engagement_score, keywords, metadata, is_verified,
        status, analysis_attempts, last_error, analyzed_at
      FROM news 
      WHERE id = $1
    `;

    const result = await db.query(query, [id]);

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToNewsItem(result.rows[0]);
  }

  async getNewsByOriginalId(
    originalId: string,
    source: string,
  ): Promise<NewsItem | null> {
    const query = `
      SELECT 
        id, title, description, content, source, channel, original_id,
        sentiment, topic, image_url, source_url,
        location_lng as lng, location_lat as lat,
        location_name, location_city, location_country,
        published_at, crawled_at, engagement_score, keywords, metadata, is_verified,
        status, analysis_attempts, last_error, analyzed_at
      FROM news 
      WHERE original_id = $1 AND source = $2
      LIMIT 1
    `;

    const result = await db.query(query, [originalId, source]);

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToNewsItem(result.rows[0]);
  }

  async getNewsByBounds(bounds: {
    north: number;
    south: number;
    east: number;
    west: number;
  }) {
    const query = `
      SELECT 
        id, title, description, source, channel, sentiment, topic, source_url,
        location_lng as lng, location_lat as lat,
        location_name, published_at, engagement_score
      FROM news 
      WHERE location_lng BETWEEN $1 AND $3
        AND location_lat BETWEEN $2 AND $4
      ORDER BY published_at DESC
      LIMIT 1000
    `;

    const result = await db.query(query, [
      bounds.west,
      bounds.south,
      bounds.east,
      bounds.north,
    ]);
    return result.rows.map(this.mapRowToNewsItem);
  }

  async getNewsNearby(
    location: { lat: number; lng: number },
    radiusKm: number,
  ) {
    // Simple bounding box approximation (1 degree ≈ 111km)
    const latDelta = radiusKm / 111;
    const lngDelta =
      radiusKm / (111 * Math.cos((location.lat * Math.PI) / 180));

    const query = `
      SELECT 
        id, title, description, source, channel, sentiment, topic, source_url,
        location_lng as lng, location_lat as lat,
        location_name, published_at, engagement_score,
        (6371 * acos(
          cos(radians($2)) * cos(radians(location_lat)) * 
          cos(radians(location_lng) - radians($1)) + 
          sin(radians($2)) * sin(radians(location_lat))
        )) as distance_km
      FROM news 
      WHERE location_lng BETWEEN $1 - $4 AND $1 + $4
        AND location_lat BETWEEN $2 - $3 AND $2 + $3
        AND location_lng IS NOT NULL 
        AND location_lat IS NOT NULL
      HAVING distance_km <= $5
      ORDER BY distance_km ASC
      LIMIT 100
    `;

    const result = await db.query(query, [
      location.lng,
      location.lat,
      latDelta,
      lngDelta,
      radiusKm,
    ]);
    return result.rows.map(this.mapRowToNewsItem);
  }

  async createNews(newsData: Partial<NewsItem>): Promise<NewsItem> {
    const query = `
      INSERT INTO news (
        title, description, content, source, channel, original_id,
        sentiment, topic, image_url, source_url, location_lng, location_lat, location_name, 
        location_city, location_country, published_at, engagement_score, 
        keywords, metadata, status, analysis_attempts
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21
      ) RETURNING 
        id, title, description, content, source, channel, original_id,
        sentiment, topic, image_url, source_url,
        location_lng as lng, location_lat as lat,
        location_name, location_city, location_country,
        published_at, crawled_at, engagement_score, keywords, metadata, is_verified,
        status, analysis_attempts, last_error, analyzed_at
    `;

    const params = [
      newsData.title,
      newsData.description,
      newsData.content,
      newsData.source,
      newsData.channel,
      newsData.originalId,
      newsData.sentiment || "neutral",
      newsData.topic || "social",
      newsData.imageUrl,
      newsData.sourceUrl,
      newsData.location?.lng,
      newsData.location?.lat,
      newsData.location?.name,
      newsData.location?.city,
      newsData.location?.country,
      newsData.publishedAt || new Date(),
      newsData.engagementScore || 0,
      newsData.keywords || [],
      JSON.stringify(newsData.metadata || {}),
      newsData.status || "pending",
      newsData.analysisAttempts || 0,
    ];

    const result = await db.query(query, params);
    return this.mapRowToNewsItem(result.rows[0]);
  }

  async updateNews(
    id: string,
    newsData: Partial<NewsItem>,
  ): Promise<NewsItem | null> {
    const updates: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (newsData.title !== undefined) {
      updates.push(`title = $${paramIndex}`);
      params.push(newsData.title);
      paramIndex++;
    }

    if (newsData.description !== undefined) {
      updates.push(`description = $${paramIndex}`);
      params.push(newsData.description);
      paramIndex++;
    }

    if (newsData.sentiment !== undefined) {
      updates.push(`sentiment = $${paramIndex}`);
      params.push(newsData.sentiment);
      paramIndex++;
    }

    if (newsData.topic !== undefined) {
      updates.push(`topic = $${paramIndex}`);
      params.push(newsData.topic);
      paramIndex++;
    }

    if (newsData.location !== undefined) {
      updates.push(`location_lng = $${paramIndex}`);
      updates.push(`location_lat = $${paramIndex + 1}`);
      updates.push(`location_name = $${paramIndex + 2}`);
      updates.push(`location_city = $${paramIndex + 3}`);
      updates.push(`location_country = $${paramIndex + 4}`);
      params.push(
        newsData.location.lng,
        newsData.location.lat,
        newsData.location.name,
        newsData.location.city,
        newsData.location.country,
      );
      paramIndex += 5;
    }

    if (updates.length === 0) {
      return this.getNewsById(id);
    }

    const query = `
      UPDATE news 
      SET ${updates.join(", ")}, updated_at = NOW()
      WHERE id = $${paramIndex}
      RETURNING *
    `;
    params.push(id);

    const result = await db.query(query, params);

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToNewsItem(result.rows[0]);
  }

  async deleteNews(id: string): Promise<boolean> {
    const query = "DELETE FROM news WHERE id = $1";
    const result = await db.query(query, [id]);
    return result.rowCount > 0;
  }

  async analyzeSentiment(
    text: string,
  ): Promise<{ sentiment: Sentiment; score: number; confidence: number }> {
    try {
      const result = sentiment.analyze(text);

      let sentimentLabel: Sentiment = "neutral";
      let confidence = 0.5;

      if (result.score > 0) {
        sentimentLabel = "positive";
        confidence = Math.min(0.5 + result.score / 10, 1);
      } else if (result.score < 0) {
        sentimentLabel = "negative";
        confidence = Math.min(0.5 + Math.abs(result.score) / 10, 1);
      }

      return {
        sentiment: sentimentLabel,
        score: result.score,
        confidence,
      };
    } catch (error) {
      logger.error("Sentiment analysis failed", error);
      return {
        sentiment: "neutral",
        score: 0,
        confidence: 0.5,
      };
    }
  }

  async getNewsStats() {
    const queries = [
      "SELECT COUNT(*) as total FROM news",
      "SELECT sentiment, COUNT(*) as count FROM news GROUP BY sentiment",
      "SELECT source, COUNT(*) as count FROM news GROUP BY source",
      "SELECT topic, COUNT(*) as count FROM news GROUP BY topic",
      `SELECT 
        DATE_TRUNC('day', published_at) as date,
        sentiment,
        COUNT(*) as count
       FROM news 
       WHERE published_at >= NOW() - INTERVAL '30 days'
       GROUP BY DATE_TRUNC('day', published_at), sentiment
       ORDER BY date DESC`,
    ];

    const [
      totalResult,
      sentimentResult,
      sourceResult,
      topicResult,
      trendResult,
    ] = await Promise.all(queries.map((query) => db.query(query)));

    return {
      total: parseInt(totalResult.rows[0].total),
      sentimentDistribution: sentimentResult.rows.reduce((acc, row) => {
        acc[row.sentiment] = parseInt(row.count);
        return acc;
      }, {}),
      sourceDistribution: sourceResult.rows.reduce((acc, row) => {
        acc[row.source] = parseInt(row.count);
        return acc;
      }, {}),
      topicDistribution: topicResult.rows.reduce((acc, row) => {
        acc[row.topic] = parseInt(row.count);
        return acc;
      }, {}),
      sentimentTrend: trendResult.rows,
    };
  }

  async getNewsStatusStats() {
    const query = `
      SELECT 
        status,
        COUNT(*) as count
      FROM news
      GROUP BY status
    `;

    const result = await db.query(query);

    const stats = {
      total: 0,
      analyzed: 0,
      pending: 0,
      processing: 0,
      failed: 0,
    };

    result.rows.forEach((row) => {
      const count = parseInt(row.count);
      stats.total += count;
      stats[row.status as keyof typeof stats] = count;
    });

    return stats;
  }

  private mapRowToNewsItem(row: any): NewsItem {
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      content: row.content,
      source: row.source,
      channel: row.channel,
      originalId: row.original_id,
      sentiment: row.sentiment,
      topic: row.topic,
      imageUrl: row.image_url,
      sourceUrl: row.source_url,
      location:
        row.lat && row.lng
          ? {
              lat: parseFloat(row.lat),
              lng: parseFloat(row.lng),
              name: row.location_name || "",
              city: row.location_city || "",
              country: row.location_country || "",
            }
          : undefined,
      publishedAt: new Date(row.published_at),
      crawledAt: new Date(row.crawled_at),
      engagementScore: row.engagement_score || 0,
      keywords: row.keywords || [],
      metadata: row.metadata || {},
      isVerified: row.is_verified || false,
      status: row.status || "pending",
      analysisAttempts: row.analysis_attempts || 0,
      lastError: row.last_error,
      analyzedAt: row.analyzed_at ? new Date(row.analyzed_at) : undefined,
    };
  }
}
