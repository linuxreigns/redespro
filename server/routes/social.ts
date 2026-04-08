import type { Express, Request, Response } from "express";
import { isAuthenticated, verifyCsrfToken } from "../middleware/auth";
import { getMetaAuthUrl, handleMetaCallback, getSocialConnections, disconnectSocial } from "../meta/oauthHandler";
import { getAllSocialInsights } from "../meta/insightsService";
import { handleTokenRefresh, isTokenExpiringSoon } from "../meta/tokenRefreshService";
import { saveCurrentMetrics, getHistoricalMetrics, getLatestMetricsDate } from "../metrics/historyService";
import { db } from "../db";
import { socialConnections } from "../../shared/models/auth";
import { eq, and } from "drizzle-orm";
import { getHistorySchema } from "../../shared/api-schemas";

export function registerSocialRoutes(app: Express) {
  console.log("[Social Routes] Registering OAuth routes");
  // OAuth connection routes - Instagram Graph API
  app.get("/api/auth/instagram/connect", isAuthenticated, (req, res) => {
    console.log("[Social Routes] /api/auth/instagram/connect hit");
    return getMetaAuthUrl(req, res);
  });
  app.get("/api/auth/facebook/connect", isAuthenticated, (req, res) => {
    console.log("[Social Routes] /api/auth/facebook/connect hit");
    return getMetaAuthUrl(req, res);
  });
  
  // Callbacks - MUST match Redirect URI in Meta App Dashboard
  // Register BOTH /api/auth/ and /api/social/ paths to handle all cases
  // Meta App ID: 26255015757458540
  // Redirect URIs configured in Meta:
  //   - http://localhost:5000/api/auth/instagram/callback
  //   - http://localhost:5000/api/auth/facebook/callback
  //   - http://localhost:5000/api/social/instagram/callback
  //   - http://localhost:5000/api/social/facebook/callback
  
  // Instagram callbacks
  app.get("/api/auth/instagram/callback", (req, res) => {
    console.log("[Social Routes] /api/auth/instagram/callback hit");
    return handleMetaCallback(req, res);
  });
  app.get("/api/social/instagram/callback", (req, res) => {
    console.log("[Social Routes] /api/social/instagram/callback hit");
    return handleMetaCallback(req, res);
  });
  
  // Facebook callbacks
  app.get("/api/auth/facebook/callback", (req, res) => {
    console.log("[Social Routes] /api/auth/facebook/callback hit");
    return handleMetaCallback(req, res);
  });
  app.get("/api/social/facebook/callback", (req, res) => {
    console.log("[Social Routes] /api/social/facebook/callback hit");
    return handleMetaCallback(req, res);
  });
  
  console.log("[Social Routes] OAuth routes registered");
  
  // Connection management
  app.get("/api/social/connections", isAuthenticated, getSocialConnections);
  app.delete("/api/social/instagram/disconnect", verifyCsrfToken, isAuthenticated, disconnectSocial);
  app.delete("/api/social/facebook/disconnect", verifyCsrfToken, isAuthenticated, disconnectSocial);

  // Connection health check endpoint
  app.get("/api/social/health", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const connections = await db.select()
        .from(socialConnections)
        .where(eq(socialConnections.userId, userId));

      const now = new Date();
      const health = connections.map(conn => ({
        platform: conn.platform,
        connected: true,
        username: conn.platformUsername,
        pageName: conn.pageName,
        pageId: conn.pageId,
        expiresAt: conn.accessTokenExpiresAt,
        isExpired: conn.accessTokenExpiresAt ? now > conn.accessTokenExpiresAt : false,
        needsRefresh: isTokenExpiringSoon(conn.accessTokenExpiresAt, 7),
        daysUntilExpiry: conn.accessTokenExpiresAt 
          ? Math.round((conn.accessTokenExpiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
          : null,
      }));

      res.json({
        userId,
        connections: health,
        summary: {
          total: health.length,
          expired: health.filter(c => c.isExpired).length,
          needsRefresh: health.filter(c => c.needsRefresh && !c.isExpired).length,
          healthy: health.filter(c => !c.isExpired && !c.needsRefresh).length,
        }
      });
    } catch (error: any) {
      console.error("Error checking connection health:", error);
      res.status(500).json({ error: error.message || "Error al verificar estado de conexiones" });
    }
  });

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

      // Evitar mezclar perfiles: si Facebook e Instagram apuntan a páginas distintas,
      // se toma como perfil activo la página de Facebook y se descarta IG de otra página.
      const connections = await db
        .select({
          platform: socialConnections.platform,
          pageId: socialConnections.pageId,
          pageName: socialConnections.pageName,
        })
        .from(socialConnections)
        .where(eq(socialConnections.userId, userId));

      const facebookConn = connections.find((c) => c.platform === "facebook");
      const instagramConn = connections.find((c) => c.platform === "instagram");
      const activePageId = facebookConn?.pageId || instagramConn?.pageId || null;

      if (
        facebookConn?.pageId &&
        instagramConn?.pageId &&
        instagramConn.pageId !== facebookConn.pageId
      ) {
        (insights as any).instagram = null;
        (insights as any).instagramError =
          `Instagram está conectado a "${instagramConn.pageName || instagramConn.pageId}", pero el perfil activo es "${facebookConn.pageName || facebookConn.pageId}". Cambia IG a la misma página para evitar mezcla.`;
      }

      (insights as any).activeProfile = activePageId
        ? {
            pageId: activePageId,
            pageName: facebookConn?.pageName || instagramConn?.pageName || null,
          }
        : null;

      res.json(insights);
    } catch (error) {
      console.error("Error fetching social insights:", error);
      res.status(500).json({ error: "Error al obtener métricas" });
    }
  });

  // NEW: Reset connection endpoint (for development)
  app.post("/api/social/reset-connection", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      const { platform } = req.body;

      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      if (!platform || !["instagram", "facebook"].includes(platform)) {
        return res.status(400).json({ error: "Plataforma inválida" });
      }

      console.log(`[Social Reset] Resetting ${platform} connection for user ${userId}`);

      await db.delete(socialConnections)
        .where(and(
          eq(socialConnections.userId, userId),
          eq(socialConnections.platform, platform)
        ));

      console.log(`[Social Reset] ${platform} connection deleted for user ${userId}`);

      res.json({
        success: true,
        message: `${platform === "instagram" ? "Instagram" : "Facebook"} desconectado. Ahora puedes volver a conectar.`,
      });
    } catch (error: any) {
      console.error("[Social Reset] Error:", error);
      res.status(500).json({ error: error.message || "Error al resetear conexión" });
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
