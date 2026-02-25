/**
 * Proxy محلی برای Analysis API
 * این proxy بدون VPN به API داخلی متصل می‌شود
 *
 * نحوه استفاده:
 * 1. VPN را خاموش کنید
 * 2. این فایل را اجرا کنید: node analysis-proxy.js
 * 3. در .env تغییر دهید: ANALYSIS_API_URL=http://localhost:8001/analyze
 * 4. Backend را restart کنید
 * 5. VPN را روشن کنید
 */

import express from "express";
import axios from "axios";
import { Agent as HttpAgent } from "http";

const app = express();
const PORT = 8001;

// تنظیمات برای اتصال مستقیم بدون VPN
const httpAgent = new HttpAgent({
  keepAlive: true,
  family: 4, // Force IPv4
});

app.use(express.json({ limit: "50mb" }));

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", message: "Analysis Proxy is running" });
});

// Proxy endpoint
app.post("/analyze", async (req, res) => {
  const startTime = Date.now();

  console.log(`📤 [${new Date().toISOString()}] Received analysis request`);
  console.log(`   News count: ${req.body.news?.length || 0}`);

  try {
    // Forward request to actual API
    const response = await axios.post(
      "http://78.39.182.49:8000/analyze",
      req.body,
      {
        headers: {
          "Content-Type": "application/json",
        },
        httpAgent,
        timeout: 300000, // 5 minutes
      },
    );

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log(
      `✅ [${new Date().toISOString()}] Analysis completed in ${duration}s`,
    );
    console.log(
      `   Analyzed: ${response.data.analyzed_news?.length || 0} items`,
    );

    res.json(response.data);
  } catch (error) {
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.error(
      `❌ [${new Date().toISOString()}] Analysis failed after ${duration}s`,
    );
    console.error(`   Error: ${error.message}`);

    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else if (error.code === "ECONNREFUSED") {
      res.status(503).json({
        error: "Analysis API is not accessible",
        message: "Make sure VPN is OFF and API server is running",
      });
    } else if (error.code === "ETIMEDOUT") {
      res.status(504).json({
        error: "Analysis API timeout",
        message: "API took too long to respond",
      });
    } else {
      res.status(500).json({
        error: error.message,
        code: error.code,
      });
    }
  }
});

app.listen(PORT, () => {
  console.log("🚀 Analysis Proxy Server Started");
  console.log("================================");
  console.log(`📍 Proxy URL: http://localhost:${PORT}`);
  console.log(`🎯 Target API: http://78.39.182.49:8000`);
  console.log("");
  console.log("⚠️  IMPORTANT:");
  console.log("   1. VPN must be OFF for this proxy to work");
  console.log(
    "   2. Update .env: ANALYSIS_API_URL=http://localhost:8001/analyze",
  );
  console.log("   3. Restart backend after changing .env");
  console.log("   4. You can turn VPN ON after proxy is running");
  console.log("");
  console.log("✅ Ready to proxy analysis requests!");
  console.log("================================\n");
});

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\n👋 Shutting down proxy server...");
  process.exit(0);
});
