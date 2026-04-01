import { db } from "../db";
import { socialConnections } from "../../shared/models/auth";
import { eq, and, lte } from "drizzle-orm";
import { encryptToken, decryptToken } from "../utils/encryption";

const META_APP_ID = process.env.META_APP_ID!;
const META_APP_SECRET = process.env.META_APP_SECRET!;
const GRAPH_API_VERSION = "v21.0";
const GRAPH_API_BASE = `https://graph.facebook.com/${GRAPH_API_VERSION}`;

/**
 * Extend a short-lived token to a long-lived token (60 days)
 * This can be called with an existing long-lived token to get a new one
 */
export async function extendMetaAccessToken(shortLivedToken: string): Promise<{ accessToken: string; expiresIn: number }> {
  try {
    const response = await fetch(`${GRAPH_API_BASE}/oauth/access_token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "fb_exchange_token",
        client_id: META_APP_ID,
        client_secret: META_APP_SECRET,
        fb_exchange_token: shortLivedToken,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("[Token Refresh] Extension error:", errorData);
      throw new Error(errorData.error?.message || "Error al extender token");
    }

    const data = await response.json();
    return {
      accessToken: data.access_token,
      expiresIn: data.expires_in || 5184000, // 60 days in seconds
    };
  } catch (error) {
    console.error("[Token Refresh] Error extending token:", error);
    throw error;
  }
}

/**
 * Refresh a page access token using the user access token
 */
export async function refreshPageAccessToken(userAccessToken: string, pageId: string): Promise<string> {
  try {
    const response = await fetch(
      `${GRAPH_API_BASE}/${pageId}?fields=access_token&access_token=${userAccessToken}`
    );

    if (!response.ok) {
      const errorData = await response.json();
      console.error("[Token Refresh] Page token refresh error:", errorData);
      throw new Error(errorData.error?.message || "Error al obtener token de página");
    }

    const data = await response.json();
    return data.access_token;
  } catch (error) {
    console.error("[Token Refresh] Error refreshing page token:", error);
    throw error;
  }
}

/**
 * Check if a token is expired or about to expire (within 7 days)
 */
export function isTokenExpiringSoon(expiresAt: Date | null, thresholdDays: number = 7): boolean {
  if (!expiresAt) return true;
  const threshold = new Date(Date.now() + thresholdDays * 24 * 60 * 60 * 1000);
  return expiresAt <= threshold;
}

/**
 * Refresh Instagram connection tokens
 */
export async function refreshInstagramConnection(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const [connection] = await db
      .select()
      .from(socialConnections)
      .where(
        and(
          eq(socialConnections.userId, userId),
          eq(socialConnections.platform, "instagram")
        )
      )
      .limit(1);

    if (!connection) {
      return { success: false, error: "No hay conexión de Instagram" };
    }

    // Decrypt current token
    const currentToken = decryptToken(connection.accessToken || "");

    // Extend the user access token
    const { accessToken: newToken, expiresIn } = await extendMetaAccessToken(currentToken);

    // Refresh page access token
    if (!connection.pageId) {
      return { success: false, error: "No hay página asociada" };
    }

    const newPageToken = await refreshPageAccessToken(newToken, connection.pageId);

    const expiresAt = new Date(Date.now() + expiresIn * 1000);

    // Update database
    await db
      .update(socialConnections)
      .set({
        accessToken: encryptToken(newToken),
        accessTokenExpiresAt: expiresAt,
        pageAccessToken: encryptToken(newPageToken),
        updatedAt: new Date(),
      })
      .where(eq(socialConnections.id, connection.id));

    console.log(`[Token Refresh] Instagram tokens refreshed for user ${userId}, expires: ${expiresAt.toISOString()}`);

    return { success: true };
  } catch (error: any) {
    console.error("[Token Refresh] Instagram refresh error:", error);
    return { success: false, error: error.message || "Error al refrescar tokens" };
  }
}

/**
 * Refresh Facebook connection tokens
 */
export async function refreshFacebookConnection(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const [connection] = await db
      .select()
      .from(socialConnections)
      .where(
        and(
          eq(socialConnections.userId, userId),
          eq(socialConnections.platform, "facebook")
        )
      )
      .limit(1);

    if (!connection) {
      return { success: false, error: "No hay conexión de Facebook" };
    }

    // Decrypt current token
    const currentToken = decryptToken(connection.accessToken || "");

    // Extend the user access token
    const { accessToken: newToken, expiresIn } = await extendMetaAccessToken(currentToken);

    // Refresh page access token
    if (!connection.pageId) {
      return { success: false, error: "No hay página asociada" };
    }

    const newPageToken = await refreshPageAccessToken(newToken, connection.pageId);

    const expiresAt = new Date(Date.now() + expiresIn * 1000);

    // Update database
    await db
      .update(socialConnections)
      .set({
        accessToken: encryptToken(newToken),
        accessTokenExpiresAt: expiresAt,
        pageAccessToken: encryptToken(newPageToken),
        updatedAt: new Date(),
      })
      .where(eq(socialConnections.id, connection.id));

    console.log(`[Token Refresh] Facebook tokens refreshed for user ${userId}, expires: ${expiresAt.toISOString()}`);

    return { success: true };
  } catch (error: any) {
    console.error("[Token Refresh] Facebook refresh error:", error);
    return { success: false, error: error.message || "Error al refrescar tokens" };
  }
}

/**
 * Check and refresh tokens that are about to expire
 * Call this periodically (e.g., daily cron job)
 */
export async function refreshExpiringTokens(): Promise<{ refreshed: number; failed: number }> {
  try {
    // Find connections expiring within 7 days
    const sevenDaysFromNow = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const expiringConnections = await db
      .select()
      .from(socialConnections)
      .where(
        and(
          lte(socialConnections.accessTokenExpiresAt, sevenDaysFromNow),
          // Only check tokens that haven't already expired completely (within 60 days window)
          lte(socialConnections.accessTokenExpiresAt, new Date())
        )
      );

    let refreshed = 0;
    let failed = 0;

    for (const conn of expiringConnections) {
      const result = conn.platform === "instagram"
        ? await refreshInstagramConnection(conn.userId)
        : await refreshFacebookConnection(conn.userId);

      if (result.success) {
        refreshed++;
      } else {
        failed++;
        console.error(`[Token Refresh] Failed to refresh ${conn.platform} token for user ${conn.userId}: ${result.error}`);
      }
    }

    return { refreshed, failed };
  } catch (error) {
    console.error("[Token Refresh] Batch refresh error:", error);
    return { refreshed: 0, failed: 0 };
  }
}

/**
 * Manual token refresh endpoint handler
 */
export async function handleTokenRefresh(userId: string, platform: "instagram" | "facebook"): Promise<{ success: boolean; error?: string; expiresAt?: Date }> {
  const result = platform === "instagram"
    ? await refreshInstagramConnection(userId)
    : await refreshFacebookConnection(userId);

  if (!result.success) {
    return result;
  }

  // Get updated connection to return new expiration
  const [connection] = await db
    .select()
    .from(socialConnections)
    .where(
      and(
        eq(socialConnections.userId, userId),
        eq(socialConnections.platform, platform)
      )
    )
    .limit(1);

  return {
    success: true,
    expiresAt: connection?.accessTokenExpiresAt || undefined,
  };
}
