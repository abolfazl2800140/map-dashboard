import { db } from "../database/connection.js";
import { logger } from "../utils/logger.js";

interface ReportsFilters {
  timeRange?: "7d" | "30d" | "90d" | "all";
  startDate?: Date;
  endDate?: Date;
}

export class ReportsService {
  private getDateRange(timeRange: string): { start: Date; end: Date } {
    const end = new Date();
    const start = new Date();

    switch (timeRange) {
      case "7d":
        start.setDate(end.getDate() - 7);
        break;
      case "30d":
        start.setDate(end.getDate() - 30);
        break;
      case "90d":
        start.setDate(end.getDate() - 90);
        break;
      case "all":
        start.setFullYear(2000); // Far back enough
        break;
      default:
        start.setDate(end.getDate() - 7);
    }

    return { start, end };
  }

  async getReportsData(filters: ReportsFilters = {}) {
    try {
      let startDate: Date;
      let endDate: Date;

      if (filters.startDate && filters.endDate) {
        startDate = filters.startDate;
        endDate = filters.endDate;
      } else {
        const range = this.getDateRange(filters.timeRange || "7d");
        startDate = range.start;
        endDate = range.end;
      }

      // Sentiment statistics
      const sentimentQuery = `
        SELECT sentiment, COUNT(*) as count
        FROM news
        WHERE published_at BETWEEN $1 AND $2
        GROUP BY sentiment
      `;
      const sentimentResult = await db.query(sentimentQuery, [
        startDate,
        endDate,
      ]);

      // Source statistics
      const sourceQuery = `
        SELECT source, COUNT(*) as count
        FROM news
        WHERE published_at BETWEEN $1 AND $2
        GROUP BY source
        ORDER BY count DESC
      `;
      const sourceResult = await db.query(sourceQuery, [startDate, endDate]);

      // Topic statistics
      const topicQuery = `
        SELECT topic, COUNT(*) as count
        FROM news
        WHERE published_at BETWEEN $1 AND $2
        GROUP BY topic
        ORDER BY count DESC
      `;
      const topicResult = await db.query(topicQuery, [startDate, endDate]);

      // Location statistics (top cities)
      const locationQuery = `
        SELECT location_city as city, COUNT(*) as count
        FROM news
        WHERE published_at BETWEEN $1 AND $2
          AND location_city IS NOT NULL
          AND location_city != ''
        GROUP BY location_city
        ORDER BY count DESC
        LIMIT 10
      `;
      const locationResult = await db.query(locationQuery, [
        startDate,
        endDate,
      ]);

      // Sentiment trend (daily for last 14 days or weekly for longer periods)
      const days = Math.ceil(
        (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24),
      );
      const interval = days <= 14 ? "day" : "week";

      const trendQuery = `
        SELECT 
          DATE_TRUNC('${interval}', published_at) as date,
          sentiment,
          COUNT(*) as count
        FROM news
        WHERE published_at BETWEEN $1 AND $2
        GROUP BY DATE_TRUNC('${interval}', published_at), sentiment
        ORDER BY date ASC
      `;
      const trendResult = await db.query(trendQuery, [startDate, endDate]);

      // Transform trend data
      const trendMap = new Map<
        string,
        { positive: number; negative: number; neutral: number }
      >();

      trendResult.rows.forEach((row) => {
        const dateKey = new Date(row.date).toISOString().split("T")[0];
        if (!trendMap.has(dateKey)) {
          trendMap.set(dateKey, { positive: 0, negative: 0, neutral: 0 });
        }
        const data = trendMap.get(dateKey)!;
        data[row.sentiment as "positive" | "negative" | "neutral"] = parseInt(
          row.count,
        );
      });

      const sentimentTrend = Array.from(trendMap.entries()).map(
        ([date, data]) => ({
          date,
          ...data,
        }),
      );

      // Weekly activity (day of week)
      const weeklyQuery = `
        SELECT 
          TO_CHAR(published_at, 'Day') as day,
          EXTRACT(DOW FROM published_at) as day_num,
          COUNT(*) as news_count
        FROM news
        WHERE published_at BETWEEN $1 AND $2
        GROUP BY TO_CHAR(published_at, 'Day'), EXTRACT(DOW FROM published_at)
        ORDER BY day_num
      `;
      const weeklyResult = await db.query(weeklyQuery, [startDate, endDate]);

      // Persian day names
      const persianDays = [
        "یکشنبه",
        "دوشنبه",
        "سه‌شنبه",
        "چهارشنبه",
        "پنج‌شنبه",
        "جمعه",
        "شنبه",
      ];

      const weeklyActivity = weeklyResult.rows.map((row) => ({
        day: persianDays[parseInt(row.day_num)],
        news: parseInt(row.news_count),
        alerts: 0, // We don't have alerts table yet
      }));

      // Alerts by type (mock for now - we don't have alerts table)
      const alertsByType = [
        { type: "political", count: 0 },
        { type: "economic", count: 0 },
        { type: "social", count: 0 },
      ];

      // Alerts by severity (mock for now)
      const alertsBySeverity = [
        { severity: "critical", count: 0 },
        { severity: "high", count: 0 },
        { severity: "medium", count: 0 },
        { severity: "low", count: 0 },
      ];

      return {
        sentimentStats: sentimentResult.rows.map((row) => ({
          sentiment: row.sentiment,
          count: parseInt(row.count),
        })),
        sourceStats: sourceResult.rows.map((row) => ({
          source: row.source,
          count: parseInt(row.count),
        })),
        topicStats: topicResult.rows.map((row) => ({
          topic: row.topic,
          count: parseInt(row.count),
        })),
        locationStats: locationResult.rows.map((row) => ({
          city: row.city,
          count: parseInt(row.count),
        })),
        sentimentTrend,
        weeklyActivity,
        alertsByType,
        alertsBySeverity,
      };
    } catch (error) {
      logger.error("Error fetching reports data", error);
      throw error;
    }
  }

  async getDashboardData(timeRange: string) {
    return this.getReportsData({ timeRange: timeRange as any });
  }

  async getSentimentReport(timeRange: string) {
    const data = await this.getReportsData({ timeRange: timeRange as any });
    return {
      stats: data.sentimentStats,
      trend: data.sentimentTrend,
    };
  }

  async getGeographicReport(timeRange: string) {
    const data = await this.getReportsData({ timeRange: timeRange as any });
    return {
      locations: data.locationStats,
    };
  }

  async getSourceReport(timeRange: string) {
    const data = await this.getReportsData({ timeRange: timeRange as any });
    return {
      sources: data.sourceStats,
    };
  }

  async getTopicReport(timeRange: string) {
    const data = await this.getReportsData({ timeRange: timeRange as any });
    return {
      topics: data.topicStats,
    };
  }

  async getAlertsReport(timeRange: string) {
    const data = await this.getReportsData({ timeRange: timeRange as any });
    return {
      byType: data.alertsByType,
      bySeverity: data.alertsBySeverity,
    };
  }

  async exportReport(format: string, timeRange: string, reportType: string) {
    const data = await this.getReportsData({ timeRange: timeRange as any });

    // Simple CSV export
    if (format === "csv") {
      let csv = "";

      if (reportType === "sentiment") {
        csv = "Sentiment,Count\n";
        data.sentimentStats.forEach((item) => {
          csv += `${item.sentiment},${item.count}\n`;
        });
      } else if (reportType === "source") {
        csv = "Source,Count\n";
        data.sourceStats.forEach((item) => {
          csv += `${item.source},${item.count}\n`;
        });
      } else if (reportType === "topic") {
        csv = "Topic,Count\n";
        data.topicStats.forEach((item) => {
          csv += `${item.topic},${item.count}\n`;
        });
      }

      return csv;
    }

    // JSON export
    return JSON.stringify(data, null, 2);
  }
}
