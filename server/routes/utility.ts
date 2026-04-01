import type { Express, Request, Response } from "express";
import { generateCsrfToken } from "../middleware/auth";

export function registerUtilityRoutes(app: Express) {
  // CSRF token endpoint - PUBLICO para permitir login
  app.get("/api/csrf-token", (req: Request, res: Response) => {
    const token = generateCsrfToken();
    res.cookie("csrfToken", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV !== "production",
      sameSite: "strict",
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    });
    res.json({ csrfToken: token });
  });

  // Debug endpoint to check session
  app.get("/api/debug/session", (req: Request, res: Response) => {
    res.json({
      hasSession: !!req.session,
      sessionId: req.sessionID,
      hasUser: !!(req.session && req.session.user),
      user: req.session?.user,
      cookies: req.cookies,
    });
  });
}
