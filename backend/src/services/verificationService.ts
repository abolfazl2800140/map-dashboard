import { db } from "../database/connection.js";
import {
  NewsVerification,
  VerificationStep,
  VerificationStatus,
} from "../types/index.js";
import { logger } from "../utils/logger.js";
import { getSocketService } from "./socketService.js";
import axios from "axios";

interface VerificationFilters {
  status?: string;
  limit: number;
  offset: number;
}

export class VerificationService {
  async getUserVerifications(userId: string, filters: VerificationFilters) {
    let query = `
      SELECT 
        id, news_url, news_title, status, progress, final_score, verdict,
        summary, sources, steps, requested_by, created_at, completed_at
      FROM news_verifications 
      WHERE requested_by = $1
    `;

    const params: any[] = [userId];
    let paramIndex = 2;

    if (filters.status) {
      query += ` AND status = $${paramIndex}`;
      params.push(filters.status);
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
    const verifications = result.rows.map(this.mapRowToVerification);

    return { verifications, total };
  }

  async getVerificationById(
    id: string,
    userId: string
  ): Promise<NewsVerification | null> {
    const query = `
      SELECT 
        id, news_url, news_title, status, progress, final_score, verdict,
        summary, sources, steps, requested_by, created_at, completed_at
      FROM news_verifications 
      WHERE id = $1 AND requested_by = $2
    `;

    const result = await db.query(query, [id, userId]);

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToVerification(result.rows[0]);
  }

  async startVerification(
    newsUrl: string,
    userId: string,
    newsTitle?: string
  ): Promise<NewsVerification> {
    // Create initial verification record
    const query = `
      INSERT INTO news_verifications (news_url, news_title, status, progress, steps, requested_by)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;

    const initialSteps = this.createInitialSteps();

    const result = await db.query(query, [
      newsUrl,
      newsTitle,
      "pending",
      0,
      JSON.stringify(initialSteps),
      userId,
    ]);

    const verification = this.mapRowToVerification(result.rows[0]);

    // Start verification process asynchronously
    this.processVerification(verification.id).catch((error) => {
      logger.error("Verification process failed", {
        verificationId: verification.id,
        error,
      });
    });

    return verification;
  }

  async cancelVerification(
    id: string,
    userId: string
  ): Promise<NewsVerification | null> {
    const query = `
      UPDATE news_verifications 
      SET status = 'failed', progress = 0, completed_at = NOW()
      WHERE id = $1 AND requested_by = $2 AND status IN ('pending', 'analyzing')
      RETURNING *
    `;

    const result = await db.query(query, [id, userId]);

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToVerification(result.rows[0]);
  }

  async getVerificationStats() {
    const queries = [
      "SELECT COUNT(*) as total FROM news_verifications",
      "SELECT status, COUNT(*) as count FROM news_verifications GROUP BY status",
      "SELECT verdict, COUNT(*) as count FROM news_verifications WHERE verdict IS NOT NULL GROUP BY verdict",
      "SELECT AVG(final_score) as avg_score FROM news_verifications WHERE final_score IS NOT NULL",
      `SELECT 
        DATE_TRUNC('day', created_at) as date,
        COUNT(*) as count
       FROM news_verifications 
       WHERE created_at >= NOW() - INTERVAL '30 days'
       GROUP BY DATE_TRUNC('day', created_at)
       ORDER BY date DESC`,
    ];

    const [totalResult, statusResult, verdictResult, scoreResult, trendResult] =
      await Promise.all(queries.map((query) => db.query(query)));

    return {
      total: parseInt(totalResult.rows[0].total),
      averageScore: parseFloat(scoreResult.rows[0].avg_score) || 0,
      statusDistribution: statusResult.rows.reduce((acc, row) => {
        acc[row.status] = parseInt(row.count);
        return acc;
      }, {}),
      verdictDistribution: verdictResult.rows.reduce((acc, row) => {
        acc[row.verdict] = parseInt(row.count);
        return acc;
      }, {}),
      trend: trendResult.rows,
    };
  }

  private async processVerification(verificationId: string) {
    try {
      // Update status to analyzing
      await this.updateVerificationStatus(verificationId, "analyzing", 10);

      // Get verification details
      const verification = await db.query(
        "SELECT * FROM news_verifications WHERE id = $1",
        [verificationId]
      );

      if (verification.rows.length === 0) {
        throw new Error("Verification not found");
      }

      const verificationData = verification.rows[0];
      const steps = JSON.parse(verificationData.steps);

      // Step 1: Fetch content
      await this.updateStepStatus(verificationId, steps, 0, "running");
      await this.updateVerificationProgress(verificationId, 20);

      const content = await this.fetchNewsContent(verificationData.news_url);
      await this.updateStepStatus(
        verificationId,
        steps,
        0,
        "completed",
        "Content fetched successfully"
      );
      await this.updateVerificationProgress(verificationId, 30);

      // Step 2: Source analysis
      await this.updateStepStatus(verificationId, steps, 1, "running");
      const sourceAnalysis = await this.analyzeSource(
        verificationData.news_url
      );
      await this.updateStepStatus(
        verificationId,
        steps,
        1,
        "completed",
        `Source credibility: ${sourceAnalysis.credibility}`
      );
      await this.updateVerificationProgress(verificationId, 50);

      // Step 3: Content analysis
      await this.updateStepStatus(verificationId, steps, 2, "running");
      const contentAnalysis = await this.analyzeContent(content);
      await this.updateStepStatus(
        verificationId,
        steps,
        2,
        "completed",
        `Content quality score: ${contentAnalysis.quality}`
      );
      await this.updateVerificationProgress(verificationId, 70);

      // Step 4: Cross-reference check
      await this.updateStepStatus(verificationId, steps, 3, "running");
      const crossReference = await this.crossReferenceCheck(content);
      await this.updateStepStatus(
        verificationId,
        steps,
        3,
        "completed",
        `Found ${crossReference.sources.length} related sources`
      );
      await this.updateVerificationProgress(verificationId, 85);

      // Step 5: Fact checking
      await this.updateStepStatus(verificationId, steps, 4, "running");
      const factCheck = await this.performFactCheck(content);
      await this.updateStepStatus(
        verificationId,
        steps,
        4,
        "completed",
        `Fact check score: ${factCheck.score}`
      );
      await this.updateVerificationProgress(verificationId, 95);

      // Step 6: Generate final report
      await this.updateStepStatus(verificationId, steps, 5, "running");
      const finalReport = await this.generateFinalReport(
        sourceAnalysis,
        contentAnalysis,
        crossReference,
        factCheck
      );
      await this.updateStepStatus(
        verificationId,
        steps,
        5,
        "completed",
        "Final report generated"
      );

      // Complete verification
      await this.completeVerification(
        verificationId,
        finalReport.score,
        finalReport.verdict,
        finalReport.summary,
        finalReport.sources
      );
    } catch (error) {
      logger.error("Verification process failed", { verificationId, error });
      await this.updateVerificationStatus(verificationId, "failed", 0);
    }
  }

  private async fetchNewsContent(url: string): Promise<string> {
    try {
      const response = await axios.get(url, {
        timeout: 10000,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; NewsVerificationBot/1.0)",
        },
      });

      // Basic content extraction (in a real implementation, you would use a proper HTML parser)
      const content = response.data
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      return content.substring(0, 5000); // Limit content length
    } catch (error) {
      logger.error("Failed to fetch news content", { url, error });
      throw new Error("Failed to fetch news content");
    }
  }

  private async analyzeSource(url: string) {
    // Basic source analysis
    const domain = new URL(url).hostname;

    // Simple credibility scoring based on domain
    const trustedDomains = ["bbc.com", "reuters.com", "ap.org", "irna.ir"];
    const credibility = trustedDomains.some((trusted) =>
      domain.includes(trusted)
    )
      ? "high"
      : "medium";

    return {
      domain,
      credibility,
      score: credibility === "high" ? 85 : 60,
    };
  }

  private async analyzeContent(content: string) {
    // Basic content analysis
    const wordCount = content.split(" ").length;
    const hasQuotes = content.includes('"') || content.includes("«");
    const hasNumbers = /\d/.test(content);

    let quality = 50;
    if (wordCount > 100) quality += 20;
    if (hasQuotes) quality += 15;
    if (hasNumbers) quality += 15;

    return {
      wordCount,
      hasQuotes,
      hasNumbers,
      quality: Math.min(quality, 100),
    };
  }

  private async crossReferenceCheck(content: string) {
    // Placeholder for cross-reference checking
    // In a real implementation, you would search for similar content across multiple sources
    return {
      sources: ["source1.com", "source2.com"],
      similarity: 75,
    };
  }

  private async performFactCheck(content: string) {
    // Placeholder for fact checking
    // In a real implementation, you would use fact-checking APIs or databases
    return {
      score: 70,
      claims: ["claim1", "claim2"],
      verified: 1,
      disputed: 0,
    };
  }

  private async generateFinalReport(
    sourceAnalysis: any,
    contentAnalysis: any,
    crossReference: any,
    factCheck: any
  ) {
    const scores = [
      sourceAnalysis.score,
      contentAnalysis.quality,
      crossReference.similarity,
      factCheck.score,
    ];

    const finalScore = Math.round(
      scores.reduce((a, b) => a + b, 0) / scores.length
    );

    let verdict: "true" | "false" | "partially_true" | "unverifiable";
    if (finalScore >= 80) verdict = "true";
    else if (finalScore >= 60) verdict = "partially_true";
    else if (finalScore >= 40) verdict = "unverifiable";
    else verdict = "false";

    const summary = `تحلیل کامل شد. امتیاز نهایی: ${finalScore}/100. منبع: ${sourceAnalysis.credibility}، کیفیت محتوا: ${contentAnalysis.quality}، تطابق با منابع دیگر: ${crossReference.similarity}%، بررسی واقعیت: ${factCheck.score}/100.`;

    return {
      score: finalScore,
      verdict,
      summary,
      sources: crossReference.sources,
    };
  }

  private createInitialSteps(): VerificationStep[] {
    return [
      {
        id: "1",
        title: "دریافت محتوا",
        description: "دریافت و استخراج محتوای خبر",
        status: "pending",
      },
      {
        id: "2",
        title: "تحلیل منبع",
        description: "بررسی اعتبار و قابلیت اطمینان منبع خبر",
        status: "pending",
      },
      {
        id: "3",
        title: "تحلیل محتوا",
        description: "بررسی کیفیت و ساختار محتوای خبر",
        status: "pending",
      },
      {
        id: "4",
        title: "مقایسه متقابل",
        description: "جستجو و مقایسه با منابع مشابه",
        status: "pending",
      },
      {
        id: "5",
        title: "بررسی واقعیت",
        description: "تأیید صحت ادعاها و اطلاعات",
        status: "pending",
      },
      {
        id: "6",
        title: "گزارش نهایی",
        description: "تولید گزارش نهایی و نتیجه‌گیری",
        status: "pending",
      },
    ];
  }

  private async updateVerificationStatus(
    id: string,
    status: VerificationStatus,
    progress: number
  ) {
    await db.query(
      "UPDATE news_verifications SET status = $1, progress = $2 WHERE id = $3",
      [status, progress, id]
    );

    // Send update via Socket.IO
    try {
      const socketService = getSocketService();
      socketService.sendVerificationUpdate(id, { status, progress });
    } catch (error) {
      logger.warn("Could not send verification update via socket", error);
    }
  }

  private async updateVerificationProgress(id: string, progress: number) {
    await db.query(
      "UPDATE news_verifications SET progress = $1 WHERE id = $2",
      [progress, id]
    );

    // Send update via Socket.IO
    try {
      const socketService = getSocketService();
      socketService.sendVerificationUpdate(id, { progress });
    } catch (error) {
      logger.warn("Could not send verification update via socket", error);
    }
  }

  private async updateStepStatus(
    id: string,
    steps: VerificationStep[],
    stepIndex: number,
    status: string,
    result?: string
  ) {
    steps[stepIndex].status = status as any;
    if (result) steps[stepIndex].result = result;
    if (status === "completed" || status === "failed") {
      steps[stepIndex].timestamp = new Date();
    }

    await db.query("UPDATE news_verifications SET steps = $1 WHERE id = $2", [
      JSON.stringify(steps),
      id,
    ]);

    // Send update via Socket.IO
    try {
      const socketService = getSocketService();
      socketService.sendVerificationUpdate(id, { steps });
    } catch (error) {
      logger.warn("Could not send verification update via socket", error);
    }
  }

  private async completeVerification(
    id: string,
    finalScore: number,
    verdict: string,
    summary: string,
    sources: string[]
  ) {
    await db.query(
      `UPDATE news_verifications 
       SET status = 'completed', progress = 100, final_score = $1, verdict = $2, 
           summary = $3, sources = $4, completed_at = NOW()
       WHERE id = $5`,
      [finalScore, verdict, summary, sources, id]
    );

    // Send final update via Socket.IO
    try {
      const socketService = getSocketService();
      socketService.sendVerificationUpdate(id, {
        status: "completed",
        progress: 100,
        finalScore,
        verdict,
        summary,
        sources,
      });
    } catch (error) {
      logger.warn("Could not send verification update via socket", error);
    }

    logger.info("Verification completed", {
      verificationId: id,
      finalScore,
      verdict,
    });
  }

  private mapRowToVerification(row: any): NewsVerification {
    return {
      id: row.id,
      newsUrl: row.news_url,
      newsTitle: row.news_title,
      status: row.status,
      progress: row.progress,
      finalScore: row.final_score,
      verdict: row.verdict,
      summary: row.summary,
      sources: row.sources || [],
      steps: JSON.parse(row.steps || "[]"),
      requestedBy: row.requested_by,
      createdAt: new Date(row.created_at),
      completedAt: row.completed_at ? new Date(row.completed_at) : undefined,
    };
  }
}
