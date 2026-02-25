import axios from "axios";
import { Agent as HttpAgent } from "http";
import { Agent as HttpsAgent } from "https";
import CircuitBreaker from "opossum";
import { logger } from "../utils/logger.js";
import { db } from "../database/connection.js";

interface NewsForAnalysis {
  id: string;
  title: string;
  description: string;
  content: string;
  source: string;
  channel: string;
  imageUrl?: string;
  sourceUrl?: string;
  publishedAt: string;
}

interface AnalysisResult {
  id: string;
  sentiment: string;
  topic: string;
  keywords: string[];
  location: {
    lat: number;
    lng: number;
    name: string;
    city: string;
    country: string;
  } | null;
  AlertScore: number;
  summary: string;
  reasoning: string;
}

interface AnalysisAPIResponse {
  analyzed_news: AnalysisResult[];
}

class AnalysisService {
  private apiUrl: string;
  private apiTimeout: number;
  private axiosInstance;
  private readonly MAX_RETRIES = 3;
  private readonly RETRY_DELAYS = [2000, 4000, 8000]; // Exponential backoff
  private circuitBreaker: CircuitBreaker;

  constructor() {
    this.apiUrl =
      process.env.ANALYSIS_API_URL || "http://78.39.182.49:8000/analyze";
    this.apiTimeout = 15000; // 15 seconds timeout

    logger.info("Analysis API configured", {
      url: this.apiUrl,
      timeout: this.apiTimeout,
    });

    this.axiosInstance = axios.create({
      httpAgent: new HttpAgent({
        keepAlive: true,
        family: 4,
      }),
      httpsAgent: new HttpsAgent({
        keepAlive: true,
        family: 4,
        rejectUnauthorized: false,
      }),
      maxRedirects: 5,
      validateStatus: (status) => status < 500,
      timeout: this.apiTimeout,
    });

    // Setup circuit breaker - FIXED: timeout > axios timeout
    this.circuitBreaker = new CircuitBreaker(this.callAnalysisAPI.bind(this), {
      timeout: 20000, // 20 seconds (> axios 15s)
      errorThresholdPercentage: 50,
      resetTimeout: 30000, // 30 seconds
      name: "analysisAPI",
    });

    this.setupCircuitBreakerEvents();
  }

  private setupCircuitBreakerEvents(): void {
    this.circuitBreaker.on("open", () => {
      logger.error("Circuit breaker opened - Analysis API is unavailable");
    });

    this.circuitBreaker.on("halfOpen", () => {
      logger.warn("Circuit breaker half-open - Testing Analysis API");
    });

    this.circuitBreaker.on("close", () => {
      logger.info("Circuit breaker closed - Analysis API is healthy");
    });

    this.circuitBreaker.on("failure", (error) => {
      logger.warn("Circuit breaker recorded failure", {
        error: error.message,
      });
    });
  }

  /**
   * Analyze a single news item by ID with transaction safety
   */
  async analyzeNewsById(newsId: string): Promise<void> {
    let attempt = 0;
    let lastError: any;

    while (attempt < this.MAX_RETRIES) {
      attempt++;

      try {
        logger.info("Job start", {
          newsId,
          attempt,
          maxRetries: this.MAX_RETRIES,
        });

        // Use transaction for atomic status updates
        await db.transaction(async (client) => {
          // Update analysis attempts and status
          await client.query(
            "UPDATE news SET analysis_attempts = $1, status = $2, updated_at = NOW() WHERE id = $3",
            [attempt, "processing", newsId],
          );

          logger.info("Status updated to processing", { newsId, attempt });

          // Fetch news from database
          const newsQuery = `
            SELECT 
              id, 
              title, 
              description, 
              content, 
              source, 
              channel,
              image_url as "imageUrl",
              source_url as "sourceUrl",
              published_at as "publishedAt"
            FROM news
            WHERE id = $1
          `;

          const result = await client.query(newsQuery, [newsId]);

          if (result.rows.length === 0) {
            throw new Error(`News item not found: ${newsId}`);
          }

          const newsItem: NewsForAnalysis = {
            id: result.rows[0].id,
            title: result.rows[0].title || "",
            description: result.rows[0].description || "",
            content: result.rows[0].content || "",
            source: result.rows[0].source || "",
            channel: result.rows[0].channel || "",
            imageUrl: result.rows[0].imageUrl,
            sourceUrl: result.rows[0].sourceUrl,
            publishedAt: result.rows[0].publishedAt
              ? new Date(result.rows[0].publishedAt).toISOString()
              : new Date().toISOString(),
          };

          // Call analysis API through circuit breaker
          const analysisResults = await this.circuitBreaker.fire([newsItem]);

          if (analysisResults.length === 0) {
            throw new Error("No analysis results returned");
          }

          // Save analysis results within same transaction
          await this.saveAnalysisResultInTransaction(
            client,
            analysisResults[0],
          );

          logger.info("Job success", {
            newsId,
            attempt,
            sentiment: analysisResults[0].sentiment,
            topic: analysisResults[0].topic,
          });
        });

        return;
      } catch (error: any) {
        lastError = error;

        const errorMessage = error.response?.data?.detail || error.message;
        const statusCode = error.response?.status;

        logger.error("Job failure", {
          newsId,
          attempt,
          error: errorMessage,
          statusCode,
          circuitBreakerOpen: this.circuitBreaker.opened,
        });

        // If this is not the last attempt, wait before retrying
        if (attempt < this.MAX_RETRIES) {
          const delay = this.RETRY_DELAYS[attempt - 1];
          logger.info(`Retry attempt scheduled`, {
            newsId,
            attempt: attempt + 1,
            delayMs: delay,
          });
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }
    }

    // All retries failed - update news status with transaction
    const errorMessage =
      lastError?.response?.data?.detail ||
      lastError?.message ||
      "Unknown error";

    try {
      await db.transaction(async (client) => {
        await client.query(
          "UPDATE news SET status = $1, last_error = $2, updated_at = NOW() WHERE id = $3",
          ["failed", errorMessage, newsId],
        );
      });

      logger.error("Transaction rollback - Job permanently failed", {
        newsId,
        attempts: this.MAX_RETRIES,
        error: errorMessage,
      });
    } catch (txError) {
      logger.error("Failed to update failed status", {
        newsId,
        error: txError,
      });
    }

    throw lastError;
  }

  /**
   * Call external analysis API (wrapped by circuit breaker)
   */
  private async callAnalysisAPI(
    newsItems: NewsForAnalysis[],
  ): Promise<AnalysisResult[]> {
    const response = (await this.axiosInstance.post(
      this.apiUrl,
      { news: newsItems },
      {
        headers: {
          "Content-Type": "application/json",
        },
      },
    )) as { data: AnalysisAPIResponse };

    return response.data.analyzed_news;
  }

  /**
   * Save analysis result within transaction
   */
  private async saveAnalysisResultInTransaction(
    client: any,
    result: AnalysisResult,
  ): Promise<void> {
    const updateQuery = `
      UPDATE news
      SET 
        sentiment = $1,
        topic = $2,
        keywords = $3,
        location_lat = $4,
        location_lng = $5,
        location_name = $6,
        location_city = $7,
        location_country = $8,
        metadata = jsonb_set(
          COALESCE(metadata, '{}'::jsonb),
          '{analysis}',
          $9::jsonb
        ),
        status = $10,
        analyzed_at = NOW(),
        updated_at = NOW()
      WHERE id = $11
    `;

    const params = [
      result.sentiment,
      result.topic,
      result.keywords,
      result.location?.lat || null,
      result.location?.lng || null,
      result.location?.name || null,
      result.location?.city || null,
      result.location?.country || null,
      JSON.stringify({
        AlertScore: result.AlertScore,
        summary: result.summary,
        reasoning: result.reasoning,
        analyzedAt: new Date().toISOString(),
        analyzedByAPI: true,
      }),
      "analyzed",
      result.id,
    ];

    await client.query(updateQuery, params);

    logger.info("Analysis result saved in transaction", { newsId: result.id });
  }

  /**
   * Batch analyze multiple news items with transaction safety
   */
  async analyzeBatch(newsIds: string[]): Promise<void> {
    const BATCH_SIZE = 20;
    const batches: string[][] = [];

    for (let i = 0; i < newsIds.length; i += BATCH_SIZE) {
      batches.push(newsIds.slice(i, i + BATCH_SIZE));
    }

    logger.info("Starting batch analysis", {
      totalItems: newsIds.length,
      batches: batches.length,
      batchSize: BATCH_SIZE,
    });

    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      logger.info(`Processing batch ${i + 1}/${batches.length}`, {
        itemsInBatch: batch.length,
      });

      await Promise.all(
        batch.map((newsId) =>
          this.analyzeNewsById(newsId).catch((error) => {
            logger.error("Batch item failed", { newsId, error: error.message });
          }),
        ),
      );
    }

    logger.info("Batch analysis completed", { totalItems: newsIds.length });
  }

  /**
   * Check if Analysis API is available
   */
  async checkAPIHealth(): Promise<boolean> {
    try {
      const response = await axios.get(
        this.apiUrl.replace("/analyze", "/health"),
        {
          timeout: 5000,
        },
      );
      return response.status === 200;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get circuit breaker stats
   */
  getCircuitBreakerStats() {
    return {
      opened: this.circuitBreaker.opened,
      halfOpen: this.circuitBreaker.halfOpen,
      closed: !this.circuitBreaker.opened && !this.circuitBreaker.halfOpen,
      stats: this.circuitBreaker.stats,
    };
  }
}

export default new AnalysisService();
