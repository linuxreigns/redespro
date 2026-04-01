import { Request } from "express";
import { db } from "../../db";
import { socialConnections, users } from "../../../shared/models/auth";
import { eq, and } from "drizzle-orm";
import { encryptToken } from "../../utils/encryption";

const GRAPH_API_VERSION = "v25.0";
const GRAPH_API_BASE = `https://graph.facebook.com/${GRAPH_API_VERSION}`;
const META_APP_ID = process.env.META_APP_ID!;
const META_APP_SECRET = process.env.META_APP_SECRET!;

/**
 * Network Setup Agent - Guía al usuario en la configuración de redes sociales
 * Automatiza el flujo de conexión de Facebook e Instagram
 */

export interface SetupSession {
  userId: string;
  step: number;
  platform: "facebook" | "instagram";
  state: string;
  nonce: string;
  timestamp: number;
  facebookPageId?: string;
  facebookPageName?: string;
  hasInstagram?: boolean;
}

export interface SetupStep {
  step: number;
  title: string;
  description: string;
  action: "oauth_redirect" | "select_page" | "verify" | "complete" | "skip";
  data?: any;
}

export interface ConnectionResult {
  success: boolean;
  platform: "facebook" | "instagram";
  pageName?: string;
  username?: string;
  error?: string;
  nextStep?: SetupStep;
}

export class NetworkSetupAgent {
  /**
   * Inicia una sesión de configuración de redes
   */
  async startSetup(userId: string, platform: "facebook" | "instagram" = "facebook"): Promise<SetupSession> {
    console.log("[NetworkSetupAgent] Starting setup for user:", userId, "platform:", platform);

    const nonce = crypto.randomUUID();
    const stateData: SetupSession = {
      userId,
      step: 1,
      platform,
      state: "",
      nonce,
      timestamp: Date.now(),
    };

    // Guardar estado en sesión (se maneja en el route handler)
    return stateData;
  }

  /**
   * Genera la URL de OAuth para Facebook
   */
  getOAuthUrl(req: Request, platform: "facebook" | "instagram", state: string): string {
    const protocol = req.headers["x-forwarded-proto"] || "http";
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const redirectUri = `${protocol}://${host}/api/network-setup/callback`;

    const scopes = platform === "instagram"
      ? ["instagram_basic", "instagram_content_publish", "pages_show_list", "pages_read_engagement"]
      : ["public_profile", "pages_show_list", "pages_read_engagement", "pages_manage_posts"];

    const authUrl = new URL("https://www.facebook.com/v25.0/dialog/oauth");
    authUrl.searchParams.set("client_id", META_APP_ID);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("scope", scopes.join(","));
    authUrl.searchParams.set("state", state);
    authUrl.searchParams.set("response_type", "code");

    console.log("[NetworkSetupAgent] Generated OAuth URL for", platform);
    return authUrl.toString();
  }

  /**
   * Procesa el callback de OAuth y guarda la conexión
   */
  async handleCallback(
    code: string,
    state: SetupSession,
    userId: string
  ): Promise<ConnectionResult> {
    console.log("[NetworkSetupAgent] Processing OAuth callback for user:", userId);

    try {
      // Obtener token de acceso
      const tokenUrl = `${GRAPH_API_BASE}/oauth/access_token`;
      const redirectUri = `http://${state.platform === "instagram" ? "localhost" : "localhost"}/api/network-setup/callback`;
      
      const tokenResponse = await fetch(tokenUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: META_APP_ID,
          client_secret: META_APP_SECRET,
          redirect_uri: redirectUri,
          code,
        }),
      });

      if (!tokenResponse.ok) {
        const error = await tokenResponse.json();
        throw new Error(error.error?.message || "Error al obtener token");
      }

      const tokenData = await tokenResponse.json();
      const shortLivedToken = tokenData.access_token;

      // Obtener token de larga duración
      const longLivedResponse = await fetch(`${GRAPH_API_BASE}/oauth/access_token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "fb_exchange_token",
          client_id: META_APP_ID,
          client_secret: META_APP_SECRET,
          fb_exchange_token: shortLivedToken,
        }),
      });

      const longLivedData = await longLivedResponse.json();
      const accessToken = longLivedData.access_token;
      const expiresIn = longLivedData.expires_in || 5184000;

      // Obtener información del usuario
      const meResponse = await fetch(`${GRAPH_API_BASE}/me?access_token=${accessToken}`);
      const meData = await meResponse.json();

      // Obtener páginas del usuario
      const pagesResponse = await fetch(
        `${GRAPH_API_BASE}/me/accounts?fields=id,name,access_token&access_token=${accessToken}`
      );
      const pagesData = await pagesResponse.json();

      if (!pagesData.data || pagesData.data.length === 0) {
        return {
          success: false,
          platform: state.platform,
          error: "No se encontraron páginas de Facebook. Asegúrate de ser administrador de al menos una página.",
        };
      }

      // Usar la primera página (o permitir selección si hay múltiples)
      const page = pagesData.data[0];
      const expiresAt = new Date(Date.now() + expiresIn * 1000);

      // Guardar conexión de Facebook
      await this.saveFacebookConnection(userId, accessToken, expiresAt, meData, page);

      // Verificar si hay Instagram conectado
      const hasInstagram = !!page.instagram_business_account;

      return {
        success: true,
        platform: "facebook",
        pageName: page.name,
        username: meData.name,
        nextStep: hasInstagram ? {
          step: 2,
          title: "Conectar Instagram",
          description: `Tu página "${page.name}" tiene Instagram Business vinculado. ¿Quieres conectarlo también?`,
          action: "select_page",
          data: { facebookPageId: page.id, hasInstagram: true },
        } : {
          step: 3,
          title: "Verificación",
          description: "Verificando conexión...",
          action: "verify",
        },
      };
    } catch (error: any) {
      console.error("[NetworkSetupAgent] Callback error:", error);
      return {
        success: false,
        platform: state.platform,
        error: error.message || "Error al conectar",
      };
    }
  }

  /**
   * Conecta Instagram usando el token de Facebook existente
   */
  async connectInstagram(
    userId: string,
    facebookPageId: string,
    facebookAccessToken: string
  ): Promise<ConnectionResult> {
    console.log("[NetworkSetupAgent] Connecting Instagram for user:", userId);

    try {
      // Obtener cuenta de Instagram vinculada
      const igResponse = await fetch(
        `${GRAPH_API_BASE}/${facebookPageId}?fields=instagram_business_account{id,username,profile_picture_url}&access_token=${facebookAccessToken}`
      );
      const igData = await igResponse.json();

      if (!igData.instagram_business_account) {
        return {
          success: false,
          platform: "instagram",
          error: "No se encontró Instagram Business vinculado a esta página",
        };
      }

      const igAccount = igData.instagram_business_account;

      // Obtener token de página
      const pageTokenResponse = await fetch(
        `${GRAPH_API_BASE}/${facebookPageId}?fields=access_token&access_token=${facebookAccessToken}`
      );
      const pageTokenData = await pageTokenResponse.json();

      const expiresAt = new Date(Date.now() + 5184000 * 1000); // 60 días

      await this.saveInstagramConnection(
        userId,
        facebookAccessToken,
        expiresAt,
        igAccount,
        facebookPageId,
        pageTokenData.access_token
      );

      return {
        success: true,
        platform: "instagram",
        pageName: igAccount.username,
        username: igAccount.username,
        nextStep: {
          step: 3,
          title: "Verificación",
          description: "Verificando conexiones...",
          action: "verify",
        },
      };
    } catch (error: any) {
      console.error("[NetworkSetupAgent] Instagram connection error:", error);
      return {
        success: false,
        platform: "instagram",
        error: error.message || "Error al conectar Instagram",
      };
    }
  }

  /**
   * Verifica todas las conexiones del usuario
   */
  async verifyConnections(userId: string): Promise<{
    facebook: boolean;
    instagram: boolean;
    details: any;
  }> {
    console.log("[NetworkSetupAgent] Verifying connections for user:", userId);

    const connections = await db.select()
      .from(socialConnections)
      .where(eq(socialConnections.userId, userId));

    const facebook = connections.some(c => c.platform === "facebook" && !this.isExpired(c));
    const instagram = connections.some(c => c.platform === "instagram" && !this.isExpired(c));

    const details = connections.map(c => ({
      platform: c.platform,
      pageName: c.pageName,
      username: c.platformUsername,
      isExpired: this.isExpired(c),
      connectedAt: c.connectedAt,
    }));

    return { facebook, instagram, details };
  }

  /**
   * Guarda conexión de Facebook en la BD
   */
  private async saveFacebookConnection(
    userId: string,
    accessToken: string,
    expiresAt: Date,
    fbUser: any,
    page: any
  ): Promise<void> {
    const existing = await db.select()
      .from(socialConnections)
      .where(and(
        eq(socialConnections.userId, userId),
        eq(socialConnections.platform, "facebook")
      ))
      .limit(1);

    const connectionData = {
      userId,
      platform: "facebook" as const,
      platformUserId: fbUser.id,
      platformUsername: fbUser.name,
      accessToken: encryptToken(accessToken),
      accessTokenExpiresAt: expiresAt,
      pageId: page.id,
      pageName: page.name,
      pageAccessToken: encryptToken(page.access_token),
      metadata: { allPages: [page] },
      updatedAt: new Date(),
    };

    if (existing.length > 0) {
      await db.update(socialConnections)
        .set(connectionData)
        .where(eq(socialConnections.id, existing[0].id));
    } else {
      await db.insert(socialConnections).values(connectionData);
    }

    console.log("[NetworkSetupAgent] Facebook connection saved for user:", userId);
  }

  /**
   * Guarda conexión de Instagram en la BD
   */
  private async saveInstagramConnection(
    userId: string,
    accessToken: string,
    expiresAt: Date,
    igAccount: any,
    pageId: string,
    pageAccessToken: string
  ): Promise<void> {
    const existing = await db.select()
      .from(socialConnections)
      .where(and(
        eq(socialConnections.userId, userId),
        eq(socialConnections.platform, "instagram")
      ))
      .limit(1);

    const connectionData = {
      userId,
      platform: "instagram" as const,
      platformUserId: igAccount.id,
      platformUsername: igAccount.username,
      accessToken: encryptToken(accessToken),
      accessTokenExpiresAt: expiresAt,
      pageId,
      pageName: igAccount.username,
      pageAccessToken: encryptToken(pageAccessToken),
      metadata: { igProfilePicture: igAccount.profile_picture_url },
      updatedAt: new Date(),
    };

    if (existing.length > 0) {
      await db.update(socialConnections)
        .set(connectionData)
        .where(eq(socialConnections.id, existing[0].id));
    } else {
      await db.insert(socialConnections).values(connectionData);
    }

    console.log("[NetworkSetupAgent] Instagram connection saved for user:", userId);
  }

  /**
   * Verifica si una conexión está expirada
   */
  private isExpired(connection: any): boolean {
    if (!connection.accessTokenExpiresAt) return false;
    return new Date() > connection.accessTokenExpiresAt;
  }
}

// Export singleton instance
export const networkSetupAgent = new NetworkSetupAgent();
