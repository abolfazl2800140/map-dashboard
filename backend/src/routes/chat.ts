import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { authenticateToken, AuthRequest } from "../middleware/auth.js";
import { ChatService } from "../services/chatService.js";

const router = Router();
const chatService = new ChatService();

// Get user's chat sessions
router.get(
  "/sessions",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const sessions = await chatService.getUserSessions(req.user!.id);

    res.json({
      success: true,
      data: sessions,
    });
  })
);

// Create new chat session
router.post(
  "/sessions",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const { mode, title } = req.body;
    const session = await chatService.createSession(req.user!.id, mode, title);

    res.status(201).json({
      success: true,
      data: session,
    });
  })
);

// Get chat session with messages
router.get(
  "/sessions/:id",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const session = await chatService.getSessionWithMessages(
      req.params.id,
      req.user!.id
    );

    if (!session) {
      return res.status(404).json({
        success: false,
        error: "Chat session not found",
      });
    }

    res.json({
      success: true,
      data: session,
    });
  })
);

// Send message to chat session
router.post(
  "/sessions/:id/messages",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const { content } = req.body;
    const result = await chatService.sendMessage(
      req.params.id,
      req.user!.id,
      content
    );

    res.json({
      success: true,
      data: result,
    });
  })
);

// Delete chat session
router.delete(
  "/sessions/:id",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res) => {
    const deleted = await chatService.deleteSession(
      req.params.id,
      req.user!.id
    );

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: "Chat session not found",
      });
    }

    res.json({
      success: true,
      message: "Chat session deleted successfully",
    });
  })
);

export default router;
