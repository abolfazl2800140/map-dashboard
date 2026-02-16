import { db } from "../database/connection.js";
import { Alert, AlertSeverity, AlertType } from "../types/index.js";
import { logger } from "../utils/logger.js";
import { getSocketService } from "./socketService.js";

interface AlertFilters {
  severity?: string[];
  type?: string[];
  isActive?: boolean;
  limit: number;
  offset: number;
}

export class AlertsService {
  async getAlerts(filters: AlertFilters) {
    let query = `
      SELECT 
        id, title, description, severity, alert_type, rule_id, related_news_ids,
        location_lng as lng, location_lat as lat,
        location_name, is_active, acknowledged_by, acknowledged_at,
        created_at, updated_at
      FROM alerts 
      WHERE 1=1
    `;

    const params: any[] = [];
    let paramIndex = 1;

    if (filters.severity && filters.severity.length > 0) {
      query += ` AND severity = ANY($${paramIndex})`;
      params.push(filters.severity);
      paramIndex++;
    }

    if (filters.type && filters.type.length > 0) {
      query += ` AND alert_type = ANY($${paramIndex})`;
      params.push(filters.type);
      paramIndex++;
    }

    if (filters.isActive !== undefined) {
      query += ` AND is_active = $${paramIndex}`;
      params.push(filters.isActive);
      paramIndex++;
    }

    // Count total
    const countQuery = query.replace(/SELECT.*FROM/, "SELECT COUNT(*) FROM");
    const countResult = await db.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count);

    // Add ordering and pagination
    query += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${
      paramIndex + 1
    }`;
    params.push(filters.limit, filters.offset);

    const result = await db.query(query, params);
    const alerts = result.rows.map(this.mapRowToAlert);

    return { alerts, total };
  }

  async getAlertById(id: string): Promise<Alert | null> {
    const query = `
      SELECT 
        id, title, description, severity, alert_type, rule_id, related_news_ids,
        location_lng as lng, location_lat as lat,
        location_name, is_active, acknowledged_by, acknowledged_at,
        created_at, updated_at
      FROM alerts 
      WHERE id = $1
    `;

    const result = await db.query(query, [id]);

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToAlert(result.rows[0]);
  }

  async createAlert(alertData: Partial<Alert>): Promise<Alert> {
    const query = `
      INSERT INTO alerts (
        title, description, severity, alert_type, rule_id, related_news_ids,
        location_lng, location_lat, location_name, is_active
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
      ) RETURNING 
        id, title, description, severity, alert_type, rule_id, related_news_ids,
        location_lng as lng, location_lat as lat,
        location_name, is_active, acknowledged_by, acknowledged_at,
        created_at, updated_at
    `;

    const params = [
      alertData.title,
      alertData.description,
      alertData.severity,
      alertData.alertType,
      alertData.ruleId,
      alertData.relatedNewsIds || [],
      alertData.location?.lng,
      alertData.location?.lat,
      alertData.location?.name,
      alertData.isActive !== false,
    ];

    const result = await db.query(query, params);
    const alert = this.mapRowToAlert(result.rows[0]);

    // Broadcast alert via Socket.IO
    try {
      const socketService = getSocketService();
      socketService.broadcastAlert(alert);
    } catch (error) {
      logger.warn("Could not broadcast alert via socket", error);
    }

    logger.info("Alert created", {
      alertId: alert.id,
      severity: alert.severity,
      type: alert.alertType,
    });

    return alert;
  }

  async updateAlert(
    id: string,
    alertData: Partial<Alert>
  ): Promise<Alert | null> {
    const updates: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (alertData.title !== undefined) {
      updates.push(`title = $${paramIndex}`);
      params.push(alertData.title);
      paramIndex++;
    }

    if (alertData.description !== undefined) {
      updates.push(`description = $${paramIndex}`);
      params.push(alertData.description);
      paramIndex++;
    }

    if (alertData.severity !== undefined) {
      updates.push(`severity = $${paramIndex}`);
      params.push(alertData.severity);
      paramIndex++;
    }

    if (alertData.isActive !== undefined) {
      updates.push(`is_active = $${paramIndex}`);
      params.push(alertData.isActive);
      paramIndex++;
    }

    if (alertData.relatedNewsIds !== undefined) {
      updates.push(`related_news_ids = $${paramIndex}`);
      params.push(alertData.relatedNewsIds);
      paramIndex++;
    }

    if (updates.length === 0) {
      return this.getAlertById(id);
    }

    const query = `
      UPDATE alerts 
      SET ${updates.join(", ")}, updated_at = NOW()
      WHERE id = $${paramIndex}
      RETURNING *
    `;
    params.push(id);

    const result = await db.query(query, params);

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToAlert(result.rows[0]);
  }

  async acknowledgeAlert(id: string, userId: string): Promise<Alert | null> {
    const query = `
      UPDATE alerts 
      SET acknowledged_by = $1, acknowledged_at = NOW(), updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `;

    const result = await db.query(query, [userId, id]);

    if (result.rows.length === 0) {
      return null;
    }

    const alert = this.mapRowToAlert(result.rows[0]);

    logger.info("Alert acknowledged", {
      alertId: alert.id,
      acknowledgedBy: userId,
    });

    return alert;
  }

  async deleteAlert(id: string): Promise<boolean> {
    const query = "DELETE FROM alerts WHERE id = $1";
    const result = await db.query(query, [id]);
    return result.rowCount > 0;
  }

  async getAlertStats() {
    const queries = [
      "SELECT COUNT(*) as total FROM alerts",
      "SELECT severity, COUNT(*) as count FROM alerts GROUP BY severity",
      "SELECT alert_type, COUNT(*) as count FROM alerts GROUP BY alert_type",
      "SELECT COUNT(*) as active FROM alerts WHERE is_active = true",
      "SELECT COUNT(*) as acknowledged FROM alerts WHERE acknowledged_by IS NOT NULL",
      `SELECT 
        DATE_TRUNC('day', created_at) as date,
        severity,
        COUNT(*) as count
       FROM alerts 
       WHERE created_at >= NOW() - INTERVAL '30 days'
       GROUP BY DATE_TRUNC('day', created_at), severity
       ORDER BY date DESC`,
    ];

    const [
      totalResult,
      severityResult,
      typeResult,
      activeResult,
      acknowledgedResult,
      trendResult,
    ] = await Promise.all(queries.map((query) => db.query(query)));

    return {
      total: parseInt(totalResult.rows[0].total),
      active: parseInt(activeResult.rows[0].active),
      acknowledged: parseInt(acknowledgedResult.rows[0].acknowledged),
      severityDistribution: severityResult.rows.reduce((acc, row) => {
        acc[row.severity] = parseInt(row.count);
        return acc;
      }, {}),
      typeDistribution: typeResult.rows.reduce((acc, row) => {
        acc[row.alert_type] = parseInt(row.count);
        return acc;
      }, {}),
      trend: trendResult.rows,
    };
  }

  // Create alert from rule match
  async createAlertFromRule(
    ruleId: string,
    matchingNewsIds: string[],
    severity: AlertSeverity = "medium"
  ) {
    // Get rule details
    const ruleResult = await db.query("SELECT * FROM rules WHERE id = $1", [
      ruleId,
    ]);
    if (ruleResult.rows.length === 0) {
      throw new Error("Rule not found");
    }

    const rule = ruleResult.rows[0];

    // Get news details for location
    const newsResult = await db.query(
      `SELECT location_lng as lng, location_lat as lat, location_name 
       FROM news WHERE id = ANY($1) AND location_lng IS NOT NULL AND location_lat IS NOT NULL LIMIT 1`,
      [matchingNewsIds]
    );

    let location;
    if (newsResult.rows.length > 0) {
      const newsLocation = newsResult.rows[0];
      location = {
        lat: parseFloat(newsLocation.lat),
        lng: parseFloat(newsLocation.lng),
        name: newsLocation.location_name,
        city: newsLocation.location_name,
        country: "Iran",
      };
    }

    const alertData: Partial<Alert> = {
      title: `Rule Alert: ${rule.name}`,
      description: `Rule "${rule.name}" matched ${matchingNewsIds.length} news items`,
      severity,
      alertType: "social", // Default type, could be determined from rule
      ruleId,
      relatedNewsIds: matchingNewsIds,
      location,
      isActive: true,
    };

    return this.createAlert(alertData);
  }

  private mapRowToAlert(row: any): Alert {
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      severity: row.severity,
      alertType: row.alert_type,
      ruleId: row.rule_id,
      relatedNewsIds: row.related_news_ids || [],
      location:
        row.lat && row.lng
          ? {
              lat: parseFloat(row.lat),
              lng: parseFloat(row.lng),
              name: row.location_name || "",
              city: row.location_name || "",
              country: "Iran",
            }
          : undefined,
      isActive: row.is_active,
      acknowledgedBy: row.acknowledged_by,
      acknowledgedAt: row.acknowledged_at
        ? new Date(row.acknowledged_at)
        : undefined,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}
