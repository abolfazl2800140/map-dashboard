import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { asyncHandler, createError } from "../middleware/errorHandler.js";
import { authenticateToken, AuthRequest } from "../middleware/auth.js";
import { db } from "../database/connection.js";
import { config } from "../config/index.js";
import { logger } from "../utils/logger.js";

const router = Router();

// Register new user
router.post(
  "/register",
  asyncHandler(async (req: any, res: any) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      throw createError("Name, email, and password are required", 400);
    }

    if (password.length < 6) {
      throw createError("Password must be at least 6 characters long", 400);
    }

    // Check if user already exists
    const existingUser = await db.query(
      "SELECT id FROM users WHERE email = $1",
      [email.toLowerCase()]
    );

    if (existingUser.rows.length > 0) {
      throw createError("User with this email already exists", 409);
    }

    // Hash password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Create user
    const result = await db.query(
      `INSERT INTO users (name, email, password_hash, role) 
     VALUES ($1, $2, $3, $4) 
     RETURNING id, name, email, role, created_at`,
      [name, email.toLowerCase(), passwordHash, "user"]
    );

    const user = result.rows[0];

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      config.auth.jwtSecret,
      { expiresIn: "7d" }
    );

    logger.info("User registered", { userId: user.id, email: user.email });

    res.status(201).json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.created_at,
        },
        token,
      },
    });
  })
);

// Login user
router.post(
  "/login",
  asyncHandler(async (req: any, res: any) => {
    const { email, password } = req.body;

    if (!email || !password) {
      throw createError("Email and password are required", 400);
    }

    // Find user
    const result = await db.query(
      "SELECT id, name, email, password_hash, role, is_active FROM users WHERE email = $1",
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      throw createError("Invalid email or password", 401);
    }

    const user = result.rows[0];

    if (!user.is_active) {
      throw createError("Account is disabled", 401);
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      throw createError("Invalid email or password", 401);
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      config.auth.jwtSecret,
      { expiresIn: "7d" }
    );

    logger.info("User logged in", { userId: user.id, email: user.email });

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        token,
      },
    });
  })
);

// Get current user profile
router.get(
  "/profile",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res: any) => {
    const result = await db.query(
      "SELECT id, name, email, role, avatar, created_at, updated_at FROM users WHERE id = $1",
      [req.user!.id]
    );

    if (result.rows.length === 0) {
      throw createError("User not found", 404);
    }

    const user = result.rows[0];

    res.json({
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        createdAt: user.created_at,
        updatedAt: user.updated_at,
      },
    });
  })
);

// Update user profile
router.put(
  "/profile",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res: any) => {
    const { name, avatar } = req.body;
    const updates: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramIndex}`);
      params.push(name);
      paramIndex++;
    }

    if (avatar !== undefined) {
      updates.push(`avatar = $${paramIndex}`);
      params.push(avatar);
      paramIndex++;
    }

    if (updates.length === 0) {
      throw createError("No fields to update", 400);
    }

    const query = `
    UPDATE users 
    SET ${updates.join(", ")}, updated_at = NOW()
    WHERE id = $${paramIndex}
    RETURNING id, name, email, role, avatar, updated_at
  `;
    params.push(req.user!.id);

    const result = await db.query(query, params);
    const user = result.rows[0];

    logger.info("User profile updated", { userId: user.id });

    res.json({
      success: true,
      data: user,
    });
  })
);

// Change password
router.put(
  "/password",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res: any) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      throw createError("Current password and new password are required", 400);
    }

    if (newPassword.length < 6) {
      throw createError("New password must be at least 6 characters long", 400);
    }

    // Get current password hash
    const result = await db.query(
      "SELECT password_hash FROM users WHERE id = $1",
      [req.user!.id]
    );

    if (result.rows.length === 0) {
      throw createError("User not found", 404);
    }

    const user = result.rows[0];

    // Verify current password
    const isValidPassword = await bcrypt.compare(
      currentPassword,
      user.password_hash
    );
    if (!isValidPassword) {
      throw createError("Current password is incorrect", 401);
    }

    // Hash new password
    const saltRounds = 12;
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

    // Update password
    await db.query(
      "UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2",
      [newPasswordHash, req.user!.id]
    );

    logger.info("User password changed", { userId: req.user!.id });

    res.json({
      success: true,
      message: "Password updated successfully",
    });
  })
);

// Refresh token
router.post(
  "/refresh",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res: any) => {
    // Generate new JWT token
    const token = jwt.sign(
      { userId: req.user!.id, email: req.user!.email, role: req.user!.role },
      config.auth.jwtSecret,
      { expiresIn: "7d" }
    );

    res.json({
      success: true,
      data: { token },
    });
  })
);

// Logout (client-side token removal, but we can log it)
router.post(
  "/logout",
  authenticateToken,
  asyncHandler(async (req: AuthRequest, res: any) => {
    logger.info("User logged out", { userId: req.user!.id });

    res.json({
      success: true,
      message: "Logged out successfully",
    });
  })
);

export default router;
