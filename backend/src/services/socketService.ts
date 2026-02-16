import { Server as SocketIOServer, Socket } from "socket.io";
import jwt from "jsonwebtoken";
import { config } from "../config/index.js";
import { logger } from "../utils/logger.js";
import { NewsItem, Alert } from "../types/index.js";

interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: string;
}

class SocketService {
  private io: SocketIOServer;
  private connectedUsers = new Map<string, string>(); // socketId -> userId

  constructor(io: SocketIOServer) {
    this.io = io;
    this.setupMiddleware();
    this.setupEventHandlers();
  }

  private setupMiddleware() {
    // Authentication middleware
    this.io.use((socket: AuthenticatedSocket, next) => {
      const token = socket.handshake.auth.token;

      if (!token) {
        return next(new Error("Authentication error"));
      }

      try {
        const decoded = jwt.verify(token, config.auth.jwtSecret) as any;
        socket.userId = decoded.userId;
        socket.userRole = decoded.role;
        next();
      } catch (err) {
        next(new Error("Authentication error"));
      }
    });
  }

  private setupEventHandlers() {
    this.io.on("connection", (socket: AuthenticatedSocket) => {
      logger.info("User connected", {
        socketId: socket.id,
        userId: socket.userId,
      });

      // Store user connection
      if (socket.userId) {
        this.connectedUsers.set(socket.id, socket.userId);
      }

      // Join user to their personal room
      if (socket.userId) {
        socket.join(`user:${socket.userId}`);
      }

      // Handle news subscription
      socket.on("subscribe:news", (filters) => {
        logger.info("User subscribed to news updates", {
          userId: socket.userId,
          filters,
        });
        socket.join("news:updates");
      });

      // Handle alerts subscription
      socket.on("subscribe:alerts", () => {
        logger.info("User subscribed to alerts", { userId: socket.userId });
        socket.join("alerts:updates");
      });

      // Handle chat room joining
      socket.on("join:chat", (sessionId: string) => {
        socket.join(`chat:${sessionId}`);
        logger.info("User joined chat session", {
          userId: socket.userId,
          sessionId,
        });
      });

      // Handle chat room leaving
      socket.on("leave:chat", (sessionId: string) => {
        socket.leave(`chat:${sessionId}`);
        logger.info("User left chat session", {
          userId: socket.userId,
          sessionId,
        });
      });

      // Handle verification subscription
      socket.on("subscribe:verification", (verificationId: string) => {
        socket.join(`verification:${verificationId}`);
        logger.info("User subscribed to verification updates", {
          userId: socket.userId,
          verificationId,
        });
      });

      // Handle disconnection
      socket.on("disconnect", () => {
        logger.info("User disconnected", {
          socketId: socket.id,
          userId: socket.userId,
        });
        this.connectedUsers.delete(socket.id);
      });

      // Handle ping/pong for connection health
      socket.on("ping", () => {
        socket.emit("pong");
      });
    });
  }

  // Broadcast new news to subscribed users
  public broadcastNews(news: NewsItem) {
    this.io.to("news:updates").emit("news:new", news);
    logger.debug("Broadcasted new news", { newsId: news.id });
  }

  // Broadcast news update
  public broadcastNewsUpdate(news: NewsItem) {
    this.io.to("news:updates").emit("news:updated", news);
    logger.debug("Broadcasted news update", { newsId: news.id });
  }

  // Broadcast new alert
  public broadcastAlert(alert: Alert) {
    this.io.to("alerts:updates").emit("alert:new", alert);
    logger.info("Broadcasted new alert", {
      alertId: alert.id,
      severity: alert.severity,
    });
  }

  // Send alert to specific user
  public sendAlertToUser(userId: string, alert: Alert) {
    this.io.to(`user:${userId}`).emit("alert:personal", alert);
    logger.info("Sent personal alert", {
      userId,
      alertId: alert.id,
    });
  }

  // Broadcast chat message to session participants
  public broadcastChatMessage(sessionId: string, message: any) {
    this.io.to(`chat:${sessionId}`).emit("chat:message", message);
    logger.debug("Broadcasted chat message", { sessionId });
  }

  // Send verification update
  public sendVerificationUpdate(verificationId: string, update: any) {
    this.io
      .to(`verification:${verificationId}`)
      .emit("verification:update", update);
    logger.debug("Sent verification update", { verificationId });
  }

  // Send system notification to all users
  public broadcastSystemNotification(notification: {
    type: "info" | "warning" | "error";
    title: string;
    message: string;
  }) {
    this.io.emit("system:notification", notification);
    logger.info("Broadcasted system notification", {
      type: notification.type,
      title: notification.title,
    });
  }

  // Get connected users count
  public getConnectedUsersCount(): number {
    return this.connectedUsers.size;
  }

  // Get connected users
  public getConnectedUsers(): string[] {
    return Array.from(this.connectedUsers.values());
  }

  // Check if user is connected
  public isUserConnected(userId: string): boolean {
    return Array.from(this.connectedUsers.values()).includes(userId);
  }
}

let socketService: SocketService;

export const setupSocketIO = (io: SocketIOServer) => {
  socketService = new SocketService(io);
  return socketService;
};

export const getSocketService = (): SocketService => {
  if (!socketService) {
    throw new Error("Socket service not initialized");
  }
  return socketService;
};
