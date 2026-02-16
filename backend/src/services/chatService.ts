import { db } from "../database/connection.js";
import { ChatSession, ChatMessage, ChatMode } from "../types/index.js";
import { logger } from "../utils/logger.js";
import { getSocketService } from "./socketService.js";
import axios from "axios";

export class ChatService {
  async getUserSessions(userId: string): Promise<ChatSession[]> {
    const query = `
      SELECT id, user_id, mode, title, created_at, updated_at
      FROM chat_sessions 
      WHERE user_id = $1
      ORDER BY updated_at DESC
    `;

    const result = await db.query(query, [userId]);
    return result.rows.map(this.mapRowToSession);
  }

  async createSession(
    userId: string,
    mode: ChatMode,
    title?: string
  ): Promise<ChatSession> {
    const query = `
      INSERT INTO chat_sessions (user_id, mode, title)
      VALUES ($1, $2, $3)
      RETURNING *
    `;

    const result = await db.query(query, [userId, mode, title]);
    return this.mapRowToSession(result.rows[0]);
  }

  async getSessionWithMessages(sessionId: string, userId: string) {
    // Get session
    const sessionQuery = `
      SELECT id, user_id, mode, title, created_at, updated_at
      FROM chat_sessions 
      WHERE id = $1 AND user_id = $2
    `;

    const sessionResult = await db.query(sessionQuery, [sessionId, userId]);

    if (sessionResult.rows.length === 0) {
      return null;
    }

    const session = this.mapRowToSession(sessionResult.rows[0]);

    // Get messages
    const messagesQuery = `
      SELECT id, session_id, role, content, mode, sources, metadata, created_at
      FROM chat_messages 
      WHERE session_id = $1
      ORDER BY created_at ASC
    `;

    const messagesResult = await db.query(messagesQuery, [sessionId]);
    const messages = messagesResult.rows.map(this.mapRowToMessage);

    return {
      ...session,
      messages,
    };
  }

  async sendMessage(sessionId: string, userId: string, content: string) {
    // Verify session belongs to user
    const sessionResult = await db.query(
      "SELECT mode FROM chat_sessions WHERE id = $1 AND user_id = $2",
      [sessionId, userId]
    );

    if (sessionResult.rows.length === 0) {
      throw new Error("Chat session not found");
    }

    const session = sessionResult.rows[0];
    const mode = session.mode as ChatMode;

    // Save user message
    const userMessage = await this.saveMessage(
      sessionId,
      "user",
      content,
      mode
    );

    // Generate assistant response
    const assistantResponse = await this.generateResponse(
      content,
      mode,
      sessionId
    );
    const assistantMessage = await this.saveMessage(
      sessionId,
      "assistant",
      assistantResponse.content,
      mode,
      assistantResponse.sources,
      assistantResponse.metadata
    );

    // Update session timestamp
    await db.query(
      "UPDATE chat_sessions SET updated_at = NOW() WHERE id = $1",
      [sessionId]
    );

    // Broadcast messages via Socket.IO
    try {
      const socketService = getSocketService();
      socketService.broadcastChatMessage(sessionId, userMessage);
      socketService.broadcastChatMessage(sessionId, assistantMessage);
    } catch (error) {
      logger.warn("Could not broadcast chat messages via socket", error);
    }

    return {
      userMessage,
      assistantMessage,
    };
  }

  async deleteSession(sessionId: string, userId: string): Promise<boolean> {
    const query = "DELETE FROM chat_sessions WHERE id = $1 AND user_id = $2";
    const result = await db.query(query, [sessionId, userId]);
    return result.rowCount > 0;
  }

  private async saveMessage(
    sessionId: string,
    role: "user" | "assistant",
    content: string,
    mode: ChatMode,
    sources?: string[],
    metadata?: Record<string, any>
  ): Promise<ChatMessage> {
    const query = `
      INSERT INTO chat_messages (session_id, role, content, mode, sources, metadata)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;

    const result = await db.query(query, [
      sessionId,
      role,
      content,
      mode,
      sources || [],
      JSON.stringify(metadata || {}),
    ]);

    return this.mapRowToMessage(result.rows[0]);
  }

  private async generateResponse(
    content: string,
    mode: ChatMode,
    sessionId: string
  ) {
    switch (mode) {
      case "internal":
        return this.generateInternalResponse(content, sessionId);
      case "web_search":
        return this.generateWebSearchResponse(content);
      case "news_link":
        return this.generateNewsLinkResponse(content);
      default:
        return {
          content: "متاسفانه نمی‌توانم به این سوال پاسخ دهم.",
          sources: [],
          metadata: {},
        };
    }
  }

  private async generateInternalResponse(content: string, sessionId: string) {
    // Simple internal responses based on keywords
    const lowerContent = content.toLowerCase();

    if (lowerContent.includes("آمار") || lowerContent.includes("statistics")) {
      // Get news statistics
      const statsQuery = `
        SELECT 
          COUNT(*) as total_news,
          COUNT(CASE WHEN sentiment = 'positive' THEN 1 END) as positive_news,
          COUNT(CASE WHEN sentiment = 'negative' THEN 1 END) as negative_news,
          COUNT(CASE WHEN sentiment = 'neutral' THEN 1 END) as neutral_news
        FROM news
        WHERE created_at >= NOW() - INTERVAL '24 hours'
      `;

      const result = await db.query(statsQuery);
      const stats = result.rows[0];

      return {
        content: `در ۲۴ ساعت گذشته:\n• تعداد کل اخبار: ${stats.total_news}\n• اخبار مثبت: ${stats.positive_news}\n• اخبار منفی: ${stats.negative_news}\n• اخبار خنثی: ${stats.neutral_news}`,
        sources: [],
        metadata: { type: "statistics", stats },
      };
    }

    if (lowerContent.includes("هشدار") || lowerContent.includes("alert")) {
      // Get recent alerts
      const alertsQuery = `
        SELECT COUNT(*) as total_alerts, severity
        FROM alerts
        WHERE created_at >= NOW() - INTERVAL '24 hours'
        GROUP BY severity
      `;

      const result = await db.query(alertsQuery);
      const alerts = result.rows;

      let response = "هشدارهای ۲۴ ساعت گذشته:\n";
      alerts.forEach((alert) => {
        response += `• ${alert.severity}: ${alert.total_alerts} مورد\n`;
      });

      return {
        content: response || "هیچ هشداری در ۲۴ ساعت گذشته ثبت نشده است.",
        sources: [],
        metadata: { type: "alerts", alerts },
      };
    }

    // Default response
    return {
      content:
        "سلام! من دستیار هوشمند سیستم نظارت اخبار هستم. می‌توانید از من درباره آمار اخبار، هشدارها، یا سایر موضوعات مرتبط سوال بپرسید.",
      sources: [],
      metadata: { type: "greeting" },
    };
  }

  private async generateWebSearchResponse(content: string) {
    // Placeholder for web search functionality
    // In a real implementation, you would integrate with search APIs
    return {
      content: "قابلیت جستجوی وب در حال توسعه است. لطفاً بعداً تلاش کنید.",
      sources: [],
      metadata: { type: "web_search", query: content },
    };
  }

  private async generateNewsLinkResponse(content: string) {
    // Extract URLs from content and analyze them
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const urls = content.match(urlRegex) || [];

    if (urls.length === 0) {
      return {
        content: "لطفاً لینک خبری که می‌خواهید تحلیل شود را ارسال کنید.",
        sources: [],
        metadata: { type: "news_link_request" },
      };
    }

    // Analyze the first URL
    const url = urls[0];

    try {
      // Basic URL analysis (in a real implementation, you would fetch and analyze the content)
      return {
        content: `لینک دریافت شد: ${url}\n\nتحلیل این خبر در حال انجام است. لطفاً کمی صبر کنید...`,
        sources: [url],
        metadata: { type: "news_link_analysis", url },
      };
    } catch (error) {
      return {
        content:
          "متاسفانه نتوانستم این لینک را تحلیل کنم. لطفاً لینک معتبری ارسال کنید.",
        sources: [],
        metadata: { type: "news_link_error", error: error.message },
      };
    }
  }

  private mapRowToSession(row: any): ChatSession {
    return {
      id: row.id,
      userId: row.user_id,
      mode: row.mode,
      title: row.title,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }

  private mapRowToMessage(row: any): ChatMessage {
    return {
      id: row.id,
      sessionId: row.session_id,
      role: row.role,
      content: row.content,
      mode: row.mode,
      sources: row.sources || [],
      metadata: row.metadata || {},
      createdAt: new Date(row.created_at),
    };
  }
}
