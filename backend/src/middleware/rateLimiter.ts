import { RateLimiterMemory } from "rate-limiter-flexible";
import { Request, Response, NextFunction } from "express";
import { logger } from "../utils/logger.js";

const rateLimiter = new RateLimiterMemory({
  points: 1000, // Number of requests (increased for development)
  duration: 60, // Per 60 seconds
});

export const rateLimiterMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await rateLimiter.consume(req.ip || "unknown");
    next();
  } catch (rejRes: any) {
    const remainingPoints = rejRes?.remainingPoints || 0;
    const msBeforeNext = rejRes?.msBeforeNext || 1000;

    logger.warn("Rate limit exceeded", {
      ip: req.ip,
      remainingPoints,
      msBeforeNext,
      url: req.url,
    });

    res.status(429).json({
      success: false,
      error: "Too many requests",
      retryAfter: Math.round(msBeforeNext / 1000),
    });
  }
};

export { rateLimiterMiddleware as rateLimiter };
