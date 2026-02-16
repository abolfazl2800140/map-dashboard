import { db } from "../database/connection.js";
import { Rule, NewsItem } from "../types/index.js";
import { logger } from "../utils/logger.js";
import { NewsService } from "./newsService.js";

export class RulesService {
  private newsService: NewsService;

  constructor() {
    this.newsService = new NewsService();
  }

  async getRules(userId: string): Promise<Rule[]> {
    const query = `
      SELECT 
        id, name, description, keywords, sources, topics, sentiment_filter,
        location_filter_bounds as location_filter_geojson,
        is_active, alert_threshold, created_by, created_at, updated_at
      FROM rules 
      WHERE created_by = $1
      ORDER BY created_at DESC
    `;

    const result = await db.query(query, [userId]);
    return result.rows.map(this.mapRowToRule);
  }

  async getRuleById(id: string, userId: string): Promise<Rule | null> {
    const query = `
      SELECT 
        id, name, description, keywords, sources, topics, sentiment_filter,
        location_filter_bounds as location_filter_geojson,
        is_active, alert_threshold, created_by, created_at, updated_at
      FROM rules 
      WHERE id = $1 AND created_by = $2
    `;

    const result = await db.query(query, [id, userId]);

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToRule(result.rows[0]);
  }

  async createRule(ruleData: Partial<Rule>): Promise<Rule> {
    const query = `
      INSERT INTO rules (
        name, description, keywords, sources, topics, sentiment_filter,
        location_filter_bounds, is_active, alert_threshold, created_by
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
      ) RETURNING *
    `;

    const params = [
      ruleData.name,
      ruleData.description,
      ruleData.keywords || [],
      ruleData.sources || [],
      ruleData.topics || [],
      ruleData.sentimentFilter || [],
      ruleData.locationFilter ? JSON.stringify(ruleData.locationFilter) : null,
      ruleData.isActive !== false,
      ruleData.alertThreshold || 1,
      ruleData.createdBy,
    ];

    const result = await db.query(query, params);
    return this.mapRowToRule(result.rows[0]);
  }

  async updateRule(
    id: string,
    ruleData: Partial<Rule>,
    userId: string
  ): Promise<Rule | null> {
    const updates: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (ruleData.name !== undefined) {
      updates.push(`name = $${paramIndex}`);
      params.push(ruleData.name);
      paramIndex++;
    }

    if (ruleData.description !== undefined) {
      updates.push(`description = $${paramIndex}`);
      params.push(ruleData.description);
      paramIndex++;
    }

    if (ruleData.keywords !== undefined) {
      updates.push(`keywords = $${paramIndex}`);
      params.push(ruleData.keywords);
      paramIndex++;
    }

    if (ruleData.sources !== undefined) {
      updates.push(`sources = $${paramIndex}`);
      params.push(ruleData.sources);
      paramIndex++;
    }

    if (ruleData.topics !== undefined) {
      updates.push(`topics = $${paramIndex}`);
      params.push(ruleData.topics);
      paramIndex++;
    }

    if (ruleData.sentimentFilter !== undefined) {
      updates.push(`sentiment_filter = $${paramIndex}`);
      params.push(ruleData.sentimentFilter);
      paramIndex++;
    }

    if (ruleData.isActive !== undefined) {
      updates.push(`is_active = $${paramIndex}`);
      params.push(ruleData.isActive);
      paramIndex++;
    }

    if (ruleData.alertThreshold !== undefined) {
      updates.push(`alert_threshold = $${paramIndex}`);
      params.push(ruleData.alertThreshold);
      paramIndex++;
    }

    if (updates.length === 0) {
      return this.getRuleById(id, userId);
    }

    const query = `
      UPDATE rules 
      SET ${updates.join(", ")}, updated_at = NOW()
      WHERE id = $${paramIndex} AND created_by = $${paramIndex + 1}
      RETURNING *
    `;
    params.push(id, userId);

    const result = await db.query(query, params);

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToRule(result.rows[0]);
  }

  async deleteRule(id: string, userId: string): Promise<boolean> {
    const query = "DELETE FROM rules WHERE id = $1 AND created_by = $2";
    const result = await db.query(query, [id, userId]);
    return result.rowCount > 0;
  }

  async testRule(ruleId: string, limit: number = 10): Promise<NewsItem[]> {
    const rule = await db.query("SELECT * FROM rules WHERE id = $1", [ruleId]);

    if (rule.rows.length === 0) {
      return [];
    }

    const ruleData = this.mapRowToRule(rule.rows[0]);
    return this.findMatchingNews(ruleData, limit);
  }

  async findMatchingNews(rule: Rule, limit: number = 100): Promise<NewsItem[]> {
    let query = `
      SELECT 
        id, title, description, content, source, channel, original_id,
        sentiment, topic, image_url, 
        location_lng as lng, location_lat as lat,
        location_name, location_city, location_country,
        published_at, crawled_at, engagement_score, keywords, metadata, is_verified
      FROM news 
      WHERE 1=1
    `;

    const params: any[] = [];
    let paramIndex = 1;

    // Keyword matching
    if (rule.keywords.length > 0) {
      const keywordConditions = rule.keywords.map(() => {
        const condition = `(title ILIKE $${paramIndex} OR description ILIKE $${paramIndex} OR $${paramIndex} = ANY(keywords))`;
        params.push(`%${rule.keywords[paramIndex - 1]}%`);
        paramIndex++;
        return condition;
      });
      query += ` AND (${keywordConditions.join(" OR ")})`;
    }

    // Source filter
    if (rule.sources.length > 0) {
      query += ` AND source = ANY($${paramIndex})`;
      params.push(rule.sources);
      paramIndex++;
    }

    // Topic filter
    if (rule.topics.length > 0) {
      query += ` AND topic = ANY($${paramIndex})`;
      params.push(rule.topics);
      paramIndex++;
    }

    // Sentiment filter
    if (rule.sentimentFilter.length > 0) {
      query += ` AND sentiment = ANY($${paramIndex})`;
      params.push(rule.sentimentFilter);
      paramIndex++;
    }

    // Location filter (if exists) - simplified for non-PostGIS
    // For now, we'll skip complex polygon filtering without PostGIS
    // You could implement simple bounding box checks if needed
    if (rule.locationFilter && rule.locationFilter.type === "Polygon") {
      // Skip complex polygon filtering without PostGIS
      // Could add simple bounding box check here if needed
    }

    query += ` ORDER BY published_at DESC LIMIT $${paramIndex}`;
    params.push(limit);

    const result = await db.query(query, params);
    return result.rows.map((row) => ({
      ...this.mapRowToNewsItem(row),
      matchReason: this.generateMatchReason(rule, row),
    }));
  }

  private generateMatchReason(rule: Rule, newsRow: any): string {
    const reasons: string[] = [];

    // Check keyword matches
    const matchedKeywords = rule.keywords.filter(
      (keyword) =>
        newsRow.title?.toLowerCase().includes(keyword.toLowerCase()) ||
        newsRow.description?.toLowerCase().includes(keyword.toLowerCase()) ||
        newsRow.keywords?.some((k: string) =>
          k.toLowerCase().includes(keyword.toLowerCase())
        )
    );

    if (matchedKeywords.length > 0) {
      reasons.push(`Keywords: ${matchedKeywords.join(", ")}`);
    }

    if (rule.sources.includes(newsRow.source)) {
      reasons.push(`Source: ${newsRow.source}`);
    }

    if (rule.topics.includes(newsRow.topic)) {
      reasons.push(`Topic: ${newsRow.topic}`);
    }

    if (rule.sentimentFilter.includes(newsRow.sentiment)) {
      reasons.push(`Sentiment: ${newsRow.sentiment}`);
    }

    return reasons.join(" | ");
  }

  private mapRowToRule(row: any): Rule {
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      keywords: row.keywords || [],
      sources: row.sources || [],
      topics: row.topics || [],
      sentimentFilter: row.sentiment_filter || [],
      locationFilter: row.location_filter_geojson
        ? JSON.parse(row.location_filter_geojson)
        : undefined,
      isActive: row.is_active,
      alertThreshold: row.alert_threshold,
      createdBy: row.created_by,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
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
    };
  }
}
