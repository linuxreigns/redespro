import type { Express, Request, Response } from "express";
import { isAuthenticated, verifyCsrfToken } from "../middleware/auth";
import { getMetaAuthUrl, handleMetaCallback, getSocialConnections, disconnectSocial } from "../meta/oauthHandler";
import { getAllSocialInsights } from "../meta/insightsService";
import { handleTokenRefresh } from "../meta/tokenRefreshService";
import { saveCurrentMetrics, getHistoricalMetrics, getLatestMetricsDate } from "../metrics/historyService";
import { db } from "../db";
import { socialConnections } from "../../shared/models/auth";
import { eq } from "drizzle-orm";
import { getHistorySchema } from "../../shared/api-schemas";

export function registerSocialRoutes(app: Express) {
  console.log("[Social Routes] Registering OAuth routes");
  // OAuth connection routes
  app.get("/api/auth/instagram/connect", isAuthenticated, (req, res) => {
    console.log("[Social Routes] /api/auth/instagram/connect hit");
    return getMetaAuthUrl(req, res);
  });
  app.get("/api/auth/facebook/connect", isAuthenticated, (req, res) => {
    console.log("[Social Routes] /api/auth/facebook/connect hit");
    return getMetaAuthUrl(req, res);
  });
  // Callbacks don't use isAuthenticated middleware - they validate session internally
  app.get("/api/auth/instagram/callback", (req, res) => {
    console.log("[Social Routes] /api/auth/instagram/callback hit");
    return handleMetaCallback(req, res);
  });
  app.get("/api/auth/facebook/callback", (req, res) => {
    console.log("[Social Routes] /api/auth/facebook/callback hit");
    return handleMetaCallback(req, res);
  });
  console.log("[Social Routes] OAuth routes registered");
  
  // Connection management
  app.get("/api/social/connections", isAuthenticated, getSocialConnections);
  app.delete("/api/social/instagram/disconnect", verifyCsrfToken, isAuthenticated, disconnectSocial);
  app.delete("/api/social/facebook/disconnect", verifyCsrfToken, isAuthenticated, disconnectSocial);

  // Token refresh endpoints
  app.post("/api/social/instagram/refresh", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const result = await handleTokenRefresh(userId, "instagram");
      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      res.json({ success: true, expiresAt: result.expiresAt });
    } catch (error) {
      console.error("Error refreshing Instagram token:", error);
      res.status(500).json({ error: "Error al refrescar token" });
    }
  });

  app.post("/api/social/facebook/refresh", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const result = await handleTokenRefresh(userId, "facebook");
      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      res.json({ success: true, expiresAt: result.expiresAt });
    } catch (error) {
      console.error("Error refreshing Facebook token:", error);
      res.status(500).json({ error: "Error al refrescar token" });
    }
  });

  // Insights endpoint
  app.get("/api/social/insights", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const insights = await getAllSocialInsights(userId);
      res.json(insights);
    } catch (error) {
      console.error("Error fetching social insights:", error);
      res.status(500).json({ error: "Error al obtener métricas" });
    }
  });

  // Debug endpoint (for development)
  app.get("/api/social/debug", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const connections = await db.select({
        id: socialConnections.id,
        platform: socialConnections.platform,
        pageId: socialConnections.pageId,
        pageName: socialConnections.pageName,
        platformUserId: socialConnections.platformUserId,
        platformUsername: socialConnections.platformUsername,
        connectedAt: socialConnections.connectedAt,
        expiresAt: socialConnections.accessTokenExpiresAt,
      }).from(socialConnections).where(eq(socialConnections.userId, userId));

      const now = new Date();
      const result = connections.map(c => ({
        ...c,
        isExpired: c.expiresAt ? now > c.expiresAt : false,
        hasPageId: !!c.pageId,
      }));

      const insights = await getAllSocialInsights(userId);

      res.json({
        userId,
        connectionCount: connections.length,
        connections: result,
        insightsStatus: {
          instagramOk: !!insights.instagram,
          facebookOk: !!insights.facebook,
          instagramError: insights.instagramError,
          facebookError: insights.facebookError,
        }
      });
    } catch (error: any) {
      console.error("Debug endpoint error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Historical metrics
  app.get("/api/social/history", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const parseResult = getHistorySchema.safeParse(req.query);
      if (!parseResult.success) {
        return res.status(400).json({ 
          error: "Datos inválidos", 
          details: parseResult.error.errors.map(e => ({ field: e.path.join("."), message: e.message }))
        });
      }

      const history = await getHistoricalMetrics(userId, Math.min(parseResult.data.days, 90));
      res.json(history);
    } catch (error) {
      console.error("Error fetching historical metrics:", error);
      res.status(500).json({ error: "Error al obtener histórico" });
    }
  });

  // Snapshot endpoint
  app.post("/api/social/snapshot", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const lastDate = await getLatestMetricsDate(userId);
      const now = new Date();

      if (lastDate) {
        const hoursSinceLastSnapshot = (now.getTime() - lastDate.getTime()) / (1000 * 60 * 60);
        if (hoursSinceLastSnapshot < 12) {
          return res.json({
            saved: false,
            message: "Ya existe un registro reciente. Espera al menos 12 horas entre capturas."
          });
        }
      }

      const result = await saveCurrentMetrics(userId);
      res.json({
        saved: true,
        instagram: result.instagram,
        facebook: result.facebook
      });
    } catch (error) {
      console.error("Error saving metrics snapshot:", error);
      res.status(500).json({ error: "Error al guardar métricas" });
    }
  });
}
