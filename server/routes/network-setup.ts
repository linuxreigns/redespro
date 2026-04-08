import type { Express, Request, Response } from "express";
import { isAuthenticated } from "../middleware/auth";
import { networkSetupAgent, type SetupSession } from "../agents/network-setup";
import { db } from "../db";
import { decryptToken } from "../utils/encryption";
import { socialConnections } from "../../shared/models/auth";
import { and, eq } from "drizzle-orm";

// Session store for setup state (in production, use Redis or database)
const setupSessions = new Map<string, SetupSession>();

export function registerNetworkSetupRoutes(app: Express) {
  console.log("[NetworkSetup] Registering routes");

  // Start setup wizard
  app.get("/api/network-setup/start", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      const platform = req.query.platform as "facebook" | "instagram" || "facebook";

      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const session = await networkSetupAgent.startSetup(userId, platform);
      
      // Generate state token
      const state = Buffer.from(JSON.stringify({
        userId,
        nonce: session.nonce,
        timestamp: Date.now(),
        platform,
      })).toString("base64");

      session.state = state;
      setupSessions.set(state, session);

      const oauthUrl = networkSetupAgent.getOAuthUrl(req, platform, state);

      res.json({
        success: true,
        sessionId: state,
        oauthUrl,
        step: 1,
      });
    } catch (error: any) {
      console.error("[NetworkSetup] Start error:", error);
      res.status(500).json({ error: error.message || "Error al iniciar configuración" });
    }
  });

  // OAuth callback handler
  app.get("/api/network-setup/callback", async (req: Request, res: Response) => {
    try {
      const { code, state: stateStr } = req.query;

      if (!code || !stateStr) {
        return res.redirect("/conectar-redes?error=Parámetros inválidos");
      }

      // Retrieve session
      let session: SetupSession;
      let stateUserId = "";
      try {
        const stateData = JSON.parse(Buffer.from(stateStr as string, "base64").toString("utf-8"));
        stateUserId = stateData.userId;
        session = setupSessions.get(stateStr as string) || {
          userId: stateData.userId,
          step: 1,
          platform: stateData.platform,
          state: stateStr as string,
          nonce: stateData.nonce,
          timestamp: stateData.timestamp,
        };
      } catch {
        return res.redirect("/conectar-redes?error=Estado inválido");
      }

      const authenticatedUserId = req.user?.claims?.sub;
      const userId = authenticatedUserId || stateUserId;

      if (!userId) {
        return res.redirect("/conectar-redes?error=No se pudo recuperar tu sesión");
      }

      // Verify state
      if (session.userId !== userId || (authenticatedUserId && authenticatedUserId !== stateUserId)) {
        return res.redirect("/conectar-redes?error=Sesión inválida");
      }

      // Check state expiry (10 minutes)
      if (Date.now() - session.timestamp > 10 * 60 * 1000) {
        setupSessions.delete(stateStr as string);
        return res.redirect("/conectar-redes?error=Sesión expirada");
      }

      // Process callback
      const protocol = (req.headers["x-forwarded-proto"] as string) || req.protocol || "http";
      const host = (req.headers["x-forwarded-host"] as string) || req.headers.host;
      const redirectUri = `${protocol}://${host}/api/network-setup/callback`;

      const result = await networkSetupAgent.handleCallback(code as string, session, userId, redirectUri);

      // Clean up session
      setupSessions.delete(stateStr as string);

      if (result.success) {
        // Redirect to wizard with result
        const nextStep = result.nextStep?.step || 3;
        return res.redirect(`/conectar-redes?success=${result.platform}&step=${nextStep}&page=${encodeURIComponent(result.pageName || "")}`);
      } else {
        return res.redirect(`/conectar-redes?error=${encodeURIComponent(result.error || "Error al conectar")}`);
      }
    } catch (error: any) {
      console.error("[NetworkSetup] Callback error:", error);
      res.redirect(`/conectar-redes?error=${encodeURIComponent(error.message || "Error de conexión")}`);
    }
  });

  // Connect Instagram (after Facebook is connected)
  app.post("/api/network-setup/connect-instagram", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      const { facebookPageId } = req.body;

      if (!userId || !facebookPageId) {
        return res.status(400).json({ error: "Datos inválidos" });
      }

      // Get Facebook access token from existing connection
      const fbConnection = await db.select()
        .from(socialConnections)
        .where(and(
          eq(socialConnections.userId, userId),
          eq(socialConnections.platform, "facebook")
        ))
        .limit(1);

      if (fbConnection.length === 0) {
        return res.status(400).json({ error: "Primero debes conectar Facebook" });
      }

      const facebookAccessToken = decryptToken(fbConnection[0].accessToken);

      // Connect Instagram
      const result = await networkSetupAgent.connectInstagram(
        userId,
        facebookPageId,
        facebookAccessToken
      );

      res.json(result);
    } catch (error: any) {
      console.error("[NetworkSetup] Connect Instagram error:", error);
      res.status(500).json({ error: error.message || "Error al conectar Instagram" });
    }
  });

  // Verify connections
  app.get("/api/network-setup/verify", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;

      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const verification = await networkSetupAgent.verifyConnections(userId);

      res.json({
        success: true,
        ...verification,
        isComplete: verification.facebook && verification.instagram,
      });
    } catch (error: any) {
      console.error("[NetworkSetup] Verify error:", error);
      res.status(500).json({ error: error.message || "Error al verificar" });
    }
  });

  // Get setup status
  app.get("/api/network-setup/status", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;

      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const connections = await db.select()
        .from(socialConnections)
        .where(eq(socialConnections.userId, userId));

      const facebook = connections.find((c) => c.platform === "facebook");
      const instagram = connections.find((c) => c.platform === "instagram");

      const now = new Date();
      const facebookConnected = !!facebook && (!facebook.accessTokenExpiresAt || now < facebook.accessTokenExpiresAt);
      const instagramConnected = !!instagram && (!instagram.accessTokenExpiresAt || now < instagram.accessTokenExpiresAt);

      res.json({
        hasFacebook: facebookConnected,
        hasInstagram: instagramConnected,
        facebookPage: facebook?.pageName || null,
        instagramAccount: instagram?.platformUsername || null,
        needsSetup: !facebookConnected,
      });
    } catch (error: any) {
      console.error("[NetworkSetup] Status error:", error);
      res.status(500).json({ error: error.message || "Error al obtener estado" });
    }
  });

  console.log("[NetworkSetup] Routes registered");
}
