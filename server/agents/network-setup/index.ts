import { Request, Response } from "express";
import crypto from "crypto";
import { db } from "../../db";
import { socialConnections } from "../../../shared/models/auth";
import { eq, and } from "drizzle-orm";
import { encryptToken, decryptToken } from "../../utils/encryption";

const META_APP_ID = process.env.META_APP_ID!;
const META_APP_SECRET = process.env.META_APP_SECRET!;
const GRAPH_API_VERSION = "v21.0";
const GRAPH_API_BASE = `https://graph.facebook.com/${GRAPH_API_VERSION}`;

export interface SetupSession {
  userId: string;
  step: number;
  platform: "facebook" | "instagram";
  state?: string;
  nonce: string;
  timestamp: number;
  facebookPageId?: string;
  facebookPageName?: string;
  facebookPageAccessToken?: string;
}

export interface SetupResult {
  success: boolean;
  nextStep?: {
    step: number;
    platform?: string;
    pageName?: string;
  };
  error?: string;
  platform: string;
  pageName?: string;
}

class NetworkSetupAgent {
  /**
   * Start the setup wizard
   */
  async startSetup(userId: string, platform: "facebook" | "instagram" = "facebook"): Promise<SetupSession> {
    const nonce = crypto.randomUUID();
    
    const session: SetupSession = {
      userId,
      step: 1,
      platform,
      nonce,
      timestamp: Date.now(),
    };

    return session;
  }

  /**
   * Get OAuth URL for the setup flow
   */
  getOAuthUrl(req: Request, platform: "facebook" | "instagram", state: string): string {
    const publicDomain = process.env.PUBLIC_DOMAIN;
    const isDev = process.env.NODE_ENV !== "production" ||
                  req.hostname === "localhost" ||
                  req.hostname === "127.0.0.1";

    const protocol = isDev ? "http" : (req.headers["x-forwarded-proto"] || "https");
    const redirectUri = `${protocol}://${req.headers.host}/api/network-setup/callback`;

    const scopes = platform === "instagram"
      ? [
          "public_profile",
          "instagram_basic",
          "instagram_content_publish",
          "instagram_manage_insights",
          "pages_show_list",
          "pages_read_engagement",
        ]
      : [
          "public_profile",
          "pages_show_list",
          "pages_read_engagement",
        ];

    const authUrl = new URL(`https://www.facebook.com/${GRAPH_API_VERSION}/dialog/oauth`);
    authUrl.searchParams.set("client_id", META_APP_ID);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("scope", scopes.join(","));
    authUrl.searchParams.set("state", state);
    authUrl.searchParams.set("response_type", "code");

    return authUrl.toString();
  }

  /**
   * Handle OAuth callback
   */
  async handleCallback(
    code: string,
    session: SetupSession,
    userId: string,
    redirectUri: string
  ): Promise<SetupResult> {
    try {
      // Exchange code for token
      const tokenResponse = await fetch(`${GRAPH_API_BASE}/oauth/access_token?` + new URLSearchParams({
        client_id: META_APP_ID,
        client_secret: META_APP_SECRET,
        redirect_uri: redirectUri,
        code: code
      }));

      if (!tokenResponse.ok) {
        const errorData = await tokenResponse.json();
        throw new Error(errorData.error?.message || "Error al obtener token");
      }

      const tokenData = await tokenResponse.json();
      const shortLivedToken = tokenData.access_token;

      // Exchange for long-lived token
      const longLivedResponse = await fetch(`${GRAPH_API_BASE}/oauth/access_token?` + new URLSearchParams({
        grant_type: "fb_exchange_token",
        client_id: META_APP_ID,
        client_secret: META_APP_SECRET,
        fb_exchange_token: shortLivedToken
      }));

      if (!longLivedResponse.ok) {
        const errorData = await longLivedResponse.json();
        throw new Error(errorData.error?.message || "Error al extender token");
      }

      const longLivedData = await longLivedResponse.json();
      const accessToken = longLivedData.access_token;
      const expiresIn = longLivedData.expires_in || 5184000;

      // Get user info
      const meResponse = await fetch(`${GRAPH_API_BASE}/me?fields=id,name&access_token=${accessToken}`);
      if (!meResponse.ok) {
        throw new Error("Error al obtener información del usuario");
      }
      const meData = await meResponse.json();

      // Save connection based on platform
      if (session.platform === "instagram") {
        await this.saveInstagramConnection(userId, accessToken, expiresIn, meData, session);
      } else {
        const pageInfo = await this.saveFacebookConnection(userId, accessToken, expiresIn, meData);
        session.facebookPageId = pageInfo.pageId;
        session.facebookPageName = pageInfo.pageName;
        session.facebookPageAccessToken = pageInfo.pageAccessToken;
      }

      return {
        success: true,
        platform: session.platform,
        pageName: session.platform === "facebook" ? session.facebookPageName : undefined,
        nextStep: session.platform === "facebook" 
          ? { step: 2, platform: "instagram", pageName: session.facebookPageName }
          : { step: 3 },
      };
    } catch (error: any) {
      console.error("[NetworkSetup] Callback error:", error);
      return {
        success: false,
        error: error.message || "Error de conexión",
        platform: session.platform,
      };
    }
  }

  /**
   * Connect Instagram after Facebook is connected
   */
  async connectInstagram(
    userId: string,
    facebookPageId: string,
    facebookAccessToken: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Get Instagram account linked to this Facebook page
      const igResponse = await fetch(
        `${GRAPH_API_BASE}/${facebookPageId}?fields=instagram_business_account{id,username}&access_token=${facebookAccessToken}`
      );

      if (!igResponse.ok) {
        throw new Error("Error al obtener cuenta de Instagram");
      }

      const igData = await igResponse.json();

      if (!igData.instagram_business_account) {
        throw new Error("No se encontró cuenta de Instagram vinculada a esta página");
      }

      const igAccount = igData.instagram_business_account;

      // Get page access token
      const pageTokenResponse = await fetch(
        `${GRAPH_API_BASE}/${facebookPageId}?fields=access_token&access_token=${facebookAccessToken}`
      );
      const pageTokenData = await pageTokenResponse.json();

      const expiresAt = new Date(Date.now() + 5184000 * 1000); // 60 days

      // Check for existing connection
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
        accessToken: encryptToken(facebookAccessToken),
        accessTokenExpiresAt: expiresAt,
        pageId: facebookPageId,
        pageName: igAccount.username,
        pageAccessToken: encryptToken(pageTokenData.access_token),
        metadata: { igAccountId: igAccount.id },
        updatedAt: new Date(),
      };

      if (existing.length > 0) {
        await db.update(socialConnections)
          .set(connectionData)
          .where(eq(socialConnections.id, existing[0].id));
      } else {
        await db.insert(socialConnections).values(connectionData);
      }

      return { success: true };
    } catch (error: any) {
      console.error("[NetworkSetup] Connect Instagram error:", error);
      return { success: false, error: error.message || "Error al conectar Instagram" };
    }
  }

  /**
   * Verify all connections
   */
  async verifyConnections(userId: string): Promise<{ facebook: boolean; instagram: boolean }> {
    const connections = await db.select()
      .from(socialConnections)
      .where(eq(socialConnections.userId, userId));

    const now = new Date();
    const facebook = connections.some(
      c => c.platform === "facebook" && (!c.accessTokenExpiresAt || now < c.accessTokenExpiresAt)
    );
    const instagram = connections.some(
      c => c.platform === "instagram" && (!c.accessTokenExpiresAt || now < c.accessTokenExpiresAt)
    );

    return { facebook, instagram };
  }

  /**
   * Save Facebook connection
   */
  private async saveFacebookConnection(
    userId: string,
    accessToken: string,
    expiresIn: number,
    fbUser: any
  ): Promise<{ pageId: string; pageName: string; pageAccessToken: string }> {
    // Get pages
    const pagesResponse = await fetch(
      `${GRAPH_API_BASE}/me/accounts?fields=id,name,access_token&access_token=${accessToken}`
    );
    const pagesData = await pagesResponse.json();

    if (!pagesData.data || pagesData.data.length === 0) {
      throw new Error("No se encontraron páginas de Facebook");
    }

    const page = pagesData.data[0];
    const expiresAt = new Date(Date.now() + expiresIn * 1000);

    // Check for existing connection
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
      metadata: {
        allPages: pagesData.data.map((p: any) => ({ id: p.id, name: p.name })),
      },
      updatedAt: new Date(),
    };

    if (existing.length > 0) {
      await db.update(socialConnections)
        .set(connectionData)
        .where(eq(socialConnections.id, existing[0].id));
    } else {
      await db.insert(socialConnections).values(connectionData);
    }

    return {
      pageId: page.id,
      pageName: page.name,
      pageAccessToken: page.access_token,
    };
  }

  /**
   * Save Instagram connection
   */
  private async saveInstagramConnection(
    userId: string,
    accessToken: string,
    expiresIn: number,
    fbUser: any,
    session?: SetupSession
  ): Promise<void> {
    // Get pages with Instagram
    const pagesResponse = await fetch(
      `${GRAPH_API_BASE}/me/accounts?fields=id,name,instagram_business_account{id,username}&access_token=${accessToken}`
    );
    const pagesData = await pagesResponse.json();

    if (!pagesData.data || pagesData.data.length === 0) {
      throw new Error("No se encontraron páginas de Facebook");
    }

    const pageWithInstagram = pagesData.data.find((p: any) => p.instagram_business_account);

    if (!pageWithInstagram) {
      throw new Error("No se encontró cuenta de Instagram vinculada");
    }

    const igAccount = pageWithInstagram.instagram_business_account;

    // Get page access token
    const pageTokenResponse = await fetch(
      `${GRAPH_API_BASE}/${pageWithInstagram.id}?fields=access_token&access_token=${accessToken}`
    );
    const pageTokenData = await pageTokenResponse.json();

    const expiresAt = new Date(Date.now() + expiresIn * 1000);

    // Check for existing connection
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
      pageId: pageWithInstagram.id,
      pageName: pageWithInstagram.name,
      pageAccessToken: encryptToken(pageTokenData.access_token),
      metadata: { fbUserId: fbUser.id, fbUserName: fbUser.name },
      updatedAt: new Date(),
    };

    if (existing.length > 0) {
      await db.update(socialConnections)
        .set(connectionData)
        .where(eq(socialConnections.id, existing[0].id));
    } else {
      await db.insert(socialConnections).values(connectionData);
    }
  }
}

export const networkSetupAgent = new NetworkSetupAgent();
