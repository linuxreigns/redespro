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
}
