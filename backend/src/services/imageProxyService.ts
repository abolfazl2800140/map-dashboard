import axios from "axios";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { logger } from "../utils/logger.js";

export class ImageProxyService {
  private cacheDir: string;
  private maxCacheSize: number = 500 * 1024 * 1024; // 500MB
  private cacheDuration: number = 7 * 24 * 60 * 60 * 1000; // 7 days

  constructor() {
    this.cacheDir = path.join(process.cwd(), "public", "images", "cache");
    this.ensureCacheDir();
  }

  private ensureCacheDir(): void {
    if (!fs.existsSync(this.cacheDir)) {
      fs.mkdirSync(this.cacheDir, { recursive: true });
      logger.info("Image cache directory created", { path: this.cacheDir });
    }
  }

  private getImageHash(url: string): string {
    return crypto.createHash("md5").update(url).digest("hex");
  }

  private getImageExtension(contentType: string): string {
    const extensions: { [key: string]: string } = {
      "image/jpeg": ".jpg",
      "image/jpg": ".jpg",
      "image/png": ".png",
      "image/gif": ".gif",
      "image/webp": ".webp",
    };
    return extensions[contentType] || ".jpg";
  }

  private getCachedImagePath(url: string): string | null {
    const hash = this.getImageHash(url);
    const extensions = [".jpg", ".png", ".gif", ".webp"];

    for (const ext of extensions) {
      const filePath = path.join(this.cacheDir, hash + ext);
      if (fs.existsSync(filePath)) {
        // Check if cache is still valid
        const stats = fs.statSync(filePath);
        const age = Date.now() - stats.mtimeMs;
        if (age < this.cacheDuration) {
          return filePath;
        } else {
          // Cache expired, delete it
          fs.unlinkSync(filePath);
          logger.debug("Expired cache deleted", { url, age });
        }
      }
    }

    return null;
  }

  async downloadAndCacheImage(url: string): Promise<string | null> {
    try {
      // Check if already cached
      const cachedPath = this.getCachedImagePath(url);
      if (cachedPath) {
        const relativePath = path.relative(
          path.join(process.cwd(), "public"),
          cachedPath,
        );
        return "/" + relativePath.replace(/\\/g, "/");
      }

      // Download image
      logger.debug("Downloading image", { url });

      const response = await axios.get(url, {
        responseType: "arraybuffer",
        timeout: 10000,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
        maxContentLength: 5 * 1024 * 1024, // 5MB max
      });

      const contentType = response.headers["content-type"];
      if (!contentType || !contentType.startsWith("image/")) {
        logger.warn("Invalid content type", { url, contentType });
        return null;
      }

      // Save to cache
      const hash = this.getImageHash(url);
      const ext = this.getImageExtension(contentType);
      const filePath = path.join(this.cacheDir, hash + ext);

      fs.writeFileSync(filePath, response.data);

      logger.info("Image cached successfully", {
        url,
        size: response.data.length,
        path: filePath,
      });

      const relativePath = path.relative(
        path.join(process.cwd(), "public"),
        filePath,
      );
      return "/" + relativePath.replace(/\\/g, "/");
    } catch (error: any) {
      logger.error("Failed to download image", {
        url,
        error: error.message,
      });
      return null;
    }
  }

  async cleanOldCache(): Promise<void> {
    try {
      const files = fs.readdirSync(this.cacheDir);
      let totalSize = 0;
      const fileStats: Array<{ path: string; size: number; mtime: number }> =
        [];

      // Collect file stats
      for (const file of files) {
        const filePath = path.join(this.cacheDir, file);
        const stats = fs.statSync(filePath);
        totalSize += stats.size;
        fileStats.push({
          path: filePath,
          size: stats.size,
          mtime: stats.mtimeMs,
        });
      }

      // If cache size exceeds limit, delete oldest files
      if (totalSize > this.maxCacheSize) {
        logger.info("Cache size exceeded, cleaning old files", {
          totalSize,
          maxSize: this.maxCacheSize,
        });

        // Sort by modification time (oldest first)
        fileStats.sort((a, b) => a.mtime - b.mtime);

        let deletedSize = 0;
        for (const file of fileStats) {
          if (totalSize - deletedSize <= this.maxCacheSize * 0.8) {
            break;
          }
          fs.unlinkSync(file.path);
          deletedSize += file.size;
          logger.debug("Deleted old cache file", { path: file.path });
        }

        logger.info("Cache cleanup completed", {
          deletedSize,
          remainingSize: totalSize - deletedSize,
        });
      }
    } catch (error: any) {
      logger.error("Failed to clean cache", { error: error.message });
    }
  }

  getCacheStats(): {
    totalFiles: number;
    totalSize: number;
    oldestFile: Date | null;
  } {
    try {
      const files = fs.readdirSync(this.cacheDir);
      let totalSize = 0;
      let oldestMtime = Date.now();

      for (const file of files) {
        const filePath = path.join(this.cacheDir, file);
        const stats = fs.statSync(filePath);
        totalSize += stats.size;
        if (stats.mtimeMs < oldestMtime) {
          oldestMtime = stats.mtimeMs;
        }
      }

      return {
        totalFiles: files.length,
        totalSize,
        oldestFile: files.length > 0 ? new Date(oldestMtime) : null,
      };
    } catch (error) {
      return {
        totalFiles: 0,
        totalSize: 0,
        oldestFile: null,
      };
    }
  }
}

export const imageProxyService = new ImageProxyService();
