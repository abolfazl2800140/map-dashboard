import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import { createServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import { config } from "./config/index.js";
import { logger } from "./utils/logger.js";
import { db } from "./database/connection.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { rateLimiter } from "./middleware/rateLimiter.js";
import { setupSocketIO } from "./services/socketService.js";

// Import routes
import healthRoutes from "./routes/health.js";
import newsRoutes from "./routes/news.js";
import rulesRoutes from "./routes/rules.js";
import alertsRoutes from "./routes/alerts.js";
import chatRoutes from "./routes/chat.js";
import verificationRoutes from "./routes/verification.js";
import crawlRoutes from "./routes/crawl.js";
import reportsRoutes from "./routes/reports.js";
import authRoutes from "./routes/auth.js";
import bookmarksRoutes from "./routes/bookmarks.js";
import topicsRoutes from "./routes/topics.js";
import imageProxyRoutes from "./routes/imageProxy.js";

const app = express();
const server = createServer(app);

// Parse CORS origins (support multiple origins separated by comma)
// In development, allow all origins for easier testing
const corsOrigins =
  config.server.nodeEnv === "development"
    ? "*"
    : config.server.corsOrigin.split(",").map((origin) => origin.trim());

const io = new SocketIOServer(server, {
  cors: {
    origin: corsOrigins,
    methods: ["GET", "POST"],
  },
});

// Middleware
app.use(helmet());
app.use(compression());
app.use(
  cors({
    origin: corsOrigins,
    credentials: true,
  }),
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(rateLimiter);

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

// API Routes
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/news", newsRoutes);
app.use("/api/rules", rulesRoutes);
app.use("/api/alerts", alertsRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/verification", verificationRoutes);
app.use("/api/crawl", crawlRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/bookmarks", bookmarksRoutes);
app.use("/api/topics", topicsRoutes);
app.use("/api/images", imageProxyRoutes);

// Serve static files (cached images)
app.use("/images", express.static("public/images"));

// Setup Socket.IO
setupSocketIO(io);

// Error handling
app.use(errorHandler);

// Start server
async function startServer() {
  try {
    // Test database connection
    const dbConnected = await db.testConnection();
    if (!dbConnected) {
      throw new Error("Failed to connect to database");
    }

    server.listen(config.server.port, () => {
      logger.info(`Server running on port ${config.server.port}`, {
        environment: config.server.nodeEnv,
        corsOrigin: config.server.corsOrigin,
      });
    });
  } catch (error) {
    logger.error("Failed to start server", error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on("SIGTERM", async () => {
  logger.info("SIGTERM received, shutting down gracefully");
  const { imageDownloadService } =
    await import("./services/imageDownloadService.js");
  imageDownloadService.stop();
  server.close(() => {
    db.close();
    process.exit(0);
  });
});

process.on("SIGINT", async () => {
  logger.info("SIGINT received, shutting down gracefully");
  const { imageDownloadService } =
    await import("./services/imageDownloadService.js");
  imageDownloadService.stop();
  server.close(() => {
    db.close();
    process.exit(0);
  });
});

startServer();
