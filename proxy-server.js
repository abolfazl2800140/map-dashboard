import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import cors from "cors";

const app = express();

// Enable CORS for all routes
app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:5174"],
    credentials: true,
  })
);

// Proxy middleware - Connect to our backend
app.use(
  "/api",
  createProxyMiddleware({
    target: "http://localhost:3001", // Our backend server
    changeOrigin: true,
    // Don't rewrite path - keep /api prefix
    onError: (err, req, res) => {
      console.error("Proxy error:", err.message);
      res.status(500).json({ error: "Backend server not available" });
    },
    onProxyReq: (proxyReq, req, res) => {
      console.log(
        "Proxying to backend:",
        req.method,
        req.url,
        "->",
        proxyReq.path
      );
    },
    onProxyRes: (proxyRes, req, res) => {
      console.log("Backend response:", proxyRes.statusCode, req.url);
    },
  })
);

const PORT = 3002;
app.listen(PORT, () => {
  console.log(`Proxy server running on http://localhost:${PORT}`);
  console.log(`Proxying /api requests to our backend at http://localhost:3001`);
});
