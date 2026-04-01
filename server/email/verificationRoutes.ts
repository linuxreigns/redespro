import { Express, Request, Response } from "express";
import crypto from "crypto";
import { db } from "../db";
import { users, type User } from "../../shared/models/auth";
import { eq } from "drizzle-orm";
import { emailService } from "./emailService";
import { isAuthenticated, AuthUser } from "../auth/emailPasswordAuth";

const VERIFICATION_TOKEN_EXPIRY = 24 * 60 * 60 * 1000; // 24 hours
const PASSWORD_RESET_TOKEN_EXPIRY = 60 * 60 * 1000; // 1 hour

function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function registerEmailVerificationRoutes(app: Express) {
  /**
   * Send verification email
   * POST /api/auth/send-verification
   */
  app.post("/api/auth/send-verification", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      if (!user) {
        return res.status(401).json({ error: "No autenticado" });
      }

      // Check if already verified
      const dbUser = await db
        .select({ emailVerifiedAt: users.emailVerifiedAt })
        .from(users)
        .where(eq(users.id, user.id))
        .limit(1)
        .then((rows) => rows[0]);

      if (dbUser?.emailVerifiedAt) {
        return res.status(400).json({ error: "El email ya está verificado" });
      }

      // Generate verification token
      const token = generateToken();
      const expiresAt = new Date(Date.now() + VERIFICATION_TOKEN_EXPIRY);

      await db
        .update(users)
        .set({
          emailVerificationToken: token,
          emailVerificationTokenExpires: expiresAt,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id));

      // Send verification email
      await emailService.sendVerificationEmail(user.email, token, user.firstName);

      res.json({ success: true, message: "Email de verificación enviado" });
    } catch (error) {
      console.error("Send verification error:", error);
      res.status(500).json({ error: "Error al enviar email de verificación" });
    }
  });

  /**
   * Verify email
   * GET /api/auth/verify-email?token=TOKEN
   */
  app.get("/api/auth/verify-email", async (req: Request, res: Response) => {
    try {
      const { token } = req.query;

      if (!token || typeof token !== "string") {
        return res.status(400).json({ error: "Token inválido" });
      }

      // Find user with valid token
      const [user] = await db
        .select()
        .from(users)
        .where(
          eq(users.emailVerificationToken, token)
        )
        .limit(1);

      if (!user) {
        return res.status(400).json({ error: "Token inválido o expirado" });
      }

      // Check if token is expired
      if (user.emailVerificationTokenExpires && user.emailVerificationTokenExpires < new Date()) {
        return res.status(400).json({ error: "Token expirado. Solicita uno nuevo." });
      }

      // Check if already verified
      if (user.emailVerifiedAt) {
        return res.status(400).json({ error: "El email ya está verificado" });
      }

      // Mark email as verified
      await db
        .update(users)
        .set({
          emailVerifiedAt: new Date(),
          emailVerificationToken: null,
          emailVerificationTokenExpires: null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id));

      // Send welcome email
      await emailService.sendWelcomeEmail(user.email, user.firstName);

      // Redirect to dashboard with success message
      res.redirect("/dashboard?email-verified=success");
    } catch (error) {
      console.error("Verify email error:", error);
      res.redirect("/dashboard?email-verified=error");
    }
  });

  /**
   * Request password reset
   * POST /api/auth/forgot-password
   */
  app.post("/api/auth/forgot-password", async (req: Request, res: Response) => {
    try {
      const { email } = req.body;

      if (!email || typeof email !== "string") {
        return res.status(400).json({ error: "Email requerido" });
      }

      // Find user
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.email, email.toLowerCase()))
        .limit(1);

      // Always return success to prevent email enumeration
      if (!user) {
        return res.json({ success: true, message: "Si el email existe, recibirás un correo para restablecer tu contraseña" });
      }

      // Generate reset token
      const token = generateToken();
      const expiresAt = new Date(Date.now() + PASSWORD_RESET_TOKEN_EXPIRY);

      await db
        .update(users)
        .set({
          passwordResetToken: token,
          passwordResetTokenExpires: expiresAt,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id));

      // Send password reset email
      await emailService.sendPasswordResetEmail(user.email, token, user.firstName);

      res.json({ success: true, message: "Si el email existe, recibirás un correo para restablecer tu contraseña" });
    } catch (error) {
      console.error("Forgot password error:", error);
      res.status(500).json({ error: "Error al procesar solicitud" });
    }
  });

  /**
   * Reset password
   * POST /api/auth/reset-password
   */
  app.post("/api/auth/reset-password", async (req: Request, res: Response) => {
    try {
      const { token, password } = req.body;

      if (!token || typeof token !== "string") {
        return res.status(400).json({ error: "Token inválido" });
      }

      if (!password || typeof password !== "string") {
        return res.status(400).json({ error: "Contraseña requerida" });
      }

      if (password.length < 8) {
        return res.status(400).json({ error: "La contraseña debe tener al menos 8 caracteres" });
      }

      // Find user with valid token
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.passwordResetToken, token))
        .limit(1);

      if (!user) {
        return res.status(400).json({ error: "Token inválido o expirado" });
      }

      // Check if token is expired
      if (user.passwordResetTokenExpires && user.passwordResetTokenExpires < new Date()) {
        return res.status(400).json({ error: "Token expirado. Solicita uno nuevo." });
      }

      // Hash new password
      const bcrypt = await import("bcryptjs");
      const passwordHash = await bcrypt.hash(password, 12);

      // Update password and clear token
      await db
        .update(users)
        .set({
          passwordHash,
          passwordResetToken: null,
          passwordResetTokenExpires: null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id));

      res.json({ success: true, message: "Contraseña actualizada exitosamente" });
    } catch (error) {
      console.error("Reset password error:", error);
      res.status(500).json({ error: "Error al restablecer contraseña" });
    }
  });

  /**
   * Check email verification status
   * GET /api/auth/verification-status
   */
  app.get("/api/auth/verification-status", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      if (!user) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const dbUser = await db
        .select({ emailVerifiedAt: users.emailVerifiedAt, email: users.email })
        .from(users)
        .where(eq(users.id, user.id))
        .limit(1)
        .then((rows) => rows[0]);

      res.json({
        verified: !!dbUser?.emailVerifiedAt,
        email: dbUser?.email,
      });
    } catch (error) {
      console.error("Verification status error:", error);
      res.status(500).json({ error: "Error al verificar estado" });
    }
  });
}
