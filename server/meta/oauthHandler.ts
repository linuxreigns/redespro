import { Request, Response } from "express";
import { db } from "../db";
import { socialConnections } from "../../shared/models/auth";
import { eq, and } from "drizzle-orm";
import { encryptToken } from "../utils/encryption";

const META_APP_ID = process.env.META_APP_ID!;
const META_APP_SECRET = process.env.META_APP_SECRET!;

const GRAPH_API_VERSION = "v25.0"; // Latest version as of 2026
const GRAPH_API_BASE = `https://graph.facebook.com/${GRAPH_API_VERSION}`;

function getRedirectUri(req: Request, platform: "instagram" | "facebook") {
  // Use HTTP for local development, HTTPS for production
  const isDev = process.env.NODE_ENV !== "production" || req.hostname === "localhost" || req.hostname === "127.0.0.1";
  const protocol = isDev ? "http" : (req.headers["x-forwarded-proto"] || "https");
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  return `${protocol}://${host}/api/auth/${platform}/callback`;
}

export function getMetaAuthUrl(req: Request, res: Response) {
  console.log("[Meta OAuth] getMetaAuthUrl called for path:", req.path);
  const platform = req.path.includes("instagram") ? "instagram" : "facebook";
  const redirectUri = getRedirectUri(req, platform);
  console.log("[Meta OAuth] Platform:", platform);
  console.log("[Meta OAuth] Redirect URI:", redirectUri);

  // Permisos necesarios para listar páginas y resolver conexiones de Facebook/Instagram.
  // Si la app no está en producción o no pasó App Review, esto funcionará solo para
  // usuarios con rol en la app (Admin/Developer/Tester) y páginas administradas por ellos.
  const scopes = platform === "instagram"
    ? [
        "public_profile",
        "pages_show_list",
        "pages_read_engagement",
        "instagram_basic",
        "instagram_content_publish",
      ]
    : [
        "public_profile",
        "pages_show_list",
        "pages_read_engagement",
        "pages_manage_posts",
      ];

  console.log("[Meta OAuth] Scopes requested:", scopes.join(", "));
  console.log("[Meta OAuth] Note: Page permissions will be requested after OAuth via Graph API");

  const nonce = crypto.randomUUID();
  const stateData = {
    platform,
    nonce,
    timestamp: Date.now(),
  };
  const state = Buffer.from(JSON.stringify(stateData)).toString("base64");

  const session = (req as any).session;
  if (session) {
    session.oauthState = { nonce, timestamp: Date.now() };
    console.log("[Meta OAuth] Saved oauthState to session");
  }

  const authUrl = new URL(`https://www.facebook.com/${GRAPH_API_VERSION}/dialog/oauth`);
  authUrl.searchParams.set("client_id", META_APP_ID);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("scope", scopes.join(","));
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("response_type", "code");

  console.log("[Meta OAuth] Redirecting to:", authUrl.toString());
  res.redirect(authUrl.toString());
}

export async function handleMetaCallback(req: Request, res: Response) {
  console.log("[Meta OAuth] Callback received for path:", req.path);
  console.log("[Meta OAuth] Full URL:", req.originalUrl);
  console.log("[Meta OAuth] Headers host:", req.headers.host);
  console.log("[Meta OAuth] Protocol:", req.protocol);
  const { code, state, error, error_description } = req.query;
  const platform = req.path.includes("instagram") ? "instagram" : "facebook";
  console.log("[Meta OAuth] Platform:", platform, "Code exists:", !!code, "State exists:", !!state);

  if (error) {
    console.error("Meta OAuth error:", error, error_description);
    return res.redirect(`/conectar-redes?error=${encodeURIComponent(error_description as string || "Error de autenticación")}`);
  }

  if (!code || !state) {
    console.error("[Meta OAuth] Missing code or state");
    return res.redirect("/conectar-redes?error=Parámetros inválidos");
  }

  try {
    // Try to get userId from session (via req.user or req.session.user)
    const userId = (req as any).user?.claims?.sub || (req as any).session?.user?.claims?.sub;
    console.log("[Meta OAuth] User ID from session:", userId);
    
    if (!userId) {
      console.error("[Meta OAuth] No user ID in session - user not authenticated");
      console.log("[Meta OAuth] req.session exists:", !!(req as any).session);
      console.log("[Meta OAuth] req.session.user:", (req as any).session?.user);
      console.log("[Meta OAuth] req.user:", (req as any).user);
      return res.redirect("/conectar-redes?error=No autenticado. Por favor inicia sesión e intenta de nuevo.");
    }

    const session = (req as any).session;
    const storedState = session?.oauthState;
    
    let stateData: { nonce?: string; timestamp?: number } = {};
    try {
      stateData = JSON.parse(Buffer.from(state as string, "base64").toString("utf-8"));
    } catch {
      return res.redirect("/conectar-redes?error=Estado inválido");
    }

    if (!storedState || storedState.nonce !== stateData.nonce) {
      console.error("OAuth state mismatch - possible CSRF attack");
      return res.redirect("/conectar-redes?error=Solicitud inválida. Por favor intenta de nuevo.");
    }

    const stateAge = Date.now() - (stateData.timestamp || 0);
    if (stateAge > 10 * 60 * 1000) {
      return res.redirect("/conectar-redes?error=La solicitud expiró. Por favor intenta de nuevo.");
    }

    delete session.oauthState;

    const redirectUri = getRedirectUri(req, platform);

    const tokenResponse = await fetch(`${GRAPH_API_BASE}/oauth/access_token?` + new URLSearchParams({
      client_id: META_APP_ID,
      client_secret: META_APP_SECRET,
      redirect_uri: redirectUri,
      code: code as string
    }));

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json();
      console.error("Token exchange error:", errorData);
      throw new Error(errorData.error?.message || "Error al obtener token");
    }

    const tokenData = await tokenResponse.json();
    const shortLivedToken = tokenData.access_token;

    const longLivedResponse = await fetch(`${GRAPH_API_BASE}/oauth/access_token?` + new URLSearchParams({
      grant_type: "fb_exchange_token",
      client_id: META_APP_ID,
      client_secret: META_APP_SECRET,
      fb_exchange_token: shortLivedToken
    }));

    if (!longLivedResponse.ok) {
      const errorData = await longLivedResponse.json();
      console.error("Long-lived token error:", errorData);
      throw new Error(errorData.error?.message || "Error al extender token");
    }

    const longLivedData = await longLivedResponse.json();
    const accessToken = longLivedData.access_token;
    const expiresIn = longLivedData.expires_in || 5184000;

    const meResponse = await fetch(`${GRAPH_API_BASE}/me?fields=id,name&access_token=${accessToken}`);
    const meData = await meResponse.json();

    if (platform === "instagram") {
      await saveInstagramConnection(userId, accessToken, expiresIn, meData);
    } else {
      await saveFacebookConnection(userId, accessToken, expiresIn, meData);
    }

    res.redirect(`/conectar-redes?success=${platform}`);
  } catch (error: any) {
    console.error("Meta callback error:", error);
    res.redirect(`/conectar-redes?error=${encodeURIComponent(error.message || "Error de conexión")}`);
  }
}

async function saveInstagramConnection(userId: string, accessToken: string, expiresIn: number, fbUser: any) {
  console.log("[Instagram OAuth] Saving connection for user:", userId);
  
  const pagesResponse = await fetch(
    `${GRAPH_API_BASE}/me/accounts?fields=id,name,instagram_business_account{id,username}&access_token=${accessToken}`
  );
  const pagesData = await pagesResponse.json();
  console.log("[Instagram OAuth] Pages found:", pagesData.data?.length || 0);

  if (!pagesData.data || pagesData.data.length === 0) {
    console.error("[Instagram OAuth] No pages found");
    throw new Error("No se encontraron páginas de Facebook conectadas");
  }

  const pageWithInstagram = pagesData.data.find((page: any) => page.instagram_business_account);
  
  if (!pageWithInstagram) {
    console.error("[Instagram OAuth] No Instagram Business account found on pages:", pagesData.data.map((p: any) => p.name));
    throw new Error("No se encontró cuenta de Instagram Business conectada a una página de Facebook");
  }

  const igAccount = pageWithInstagram.instagram_business_account;
  console.log("[Instagram OAuth] Found IG account:", igAccount.username, "ID:", igAccount.id);

  const pageTokenResponse = await fetch(
    `${GRAPH_API_BASE}/${pageWithInstagram.id}?fields=access_token&access_token=${accessToken}`
  );
  const pageTokenData = await pageTokenResponse.json();
  console.log("[Instagram OAuth] Got page token for page:", pageWithInstagram.name);

  const expiresAt = new Date(Date.now() + expiresIn * 1000);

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

  try {
    if (existing.length > 0) {
      console.log("[Instagram OAuth] Updating existing connection");
      await db.update(socialConnections)
        .set(connectionData)
        .where(eq(socialConnections.id, existing[0].id));
    } else {
      console.log("[Instagram OAuth] Creating new connection");
      await db.insert(socialConnections).values(connectionData);
    }
    console.log("[Instagram OAuth] Connection saved successfully for user:", userId);
  } catch (dbError) {
    console.error("[Instagram OAuth] Database error:", dbError);
    throw dbError;
  }
}

async function saveFacebookConnection(userId: string, accessToken: string, expiresIn: number, fbUser: any) {
  console.log("[Facebook OAuth] Saving connection for user:", userId);
  console.log("[Facebook OAuth] Access token (first 20 chars):", accessToken.substring(0, 20) + "...");
  
  // Debug: Get user's permissions
  const permissionsResponse = await fetch(
    `${GRAPH_API_BASE}/me/permissions?access_token=${accessToken}`
  );
  const permissionsData = await permissionsResponse.json();
  console.log("[Facebook OAuth] User permissions:", JSON.stringify(permissionsData, null, 2));
  
  // Debug: Get basic user info
  const userInfoResponse = await fetch(
    `${GRAPH_API_BASE}/me?fields=id,name,email&access_token=${accessToken}`
  );
  const userInfoData = await userInfoResponse.json();
  console.log("[Facebook OAuth] User info:", JSON.stringify(userInfoData, null, 2));
  
  // Debug: Get pages with full error logging
  console.log("[Facebook OAuth] Fetching pages with URL:", `${GRAPH_API_BASE}/me/accounts?fields=id,name,access_token&access_token=${accessToken.substring(0, 20)}...`);
  
  const pagesResponse = await fetch(
    `${GRAPH_API_BASE}/me/accounts?fields=id,name,access_token&access_token=${accessToken}`
  );
  console.log("[Facebook OAuth] Pages response status:", pagesResponse.status, pagesResponse.statusText);
  
  const pagesData = await pagesResponse.json();
  console.log("[Facebook OAuth] Pages response JSON:", JSON.stringify(pagesData, null, 2));
  console.log("[Facebook OAuth] Pages found:", pagesData.data?.length || 0);

  if (!pagesData.data || pagesData.data.length === 0) {
    // Check if there's an error in the response
    if (pagesData.error) {
      console.error("[Facebook OAuth] API Error:", JSON.stringify(pagesData.error, null, 2));
      throw new Error(`Facebook API Error: ${pagesData.error.message || "Unknown error"}`);
    }
    console.error("[Facebook OAuth] No pages found for user");
    console.error("[Facebook OAuth] This usually means: 1) User has no pages, 2) Missing permissions, 3) Token is invalid");
    throw new Error("No se encontraron páginas de Facebook. Asegúrate de ser administrador de al menos una página.");
  }

  const page = pagesData.data[0];
  console.log("[Facebook OAuth] Using page:", page.name, "ID:", page.id);
  console.log("[Facebook OAuth] Page access token exists:", !!page.access_token);
  
  const expiresAt = new Date(Date.now() + expiresIn * 1000);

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
    metadata: { allPages: pagesData.data.map((p: any) => ({ id: p.id, name: p.name })) },
    updatedAt: new Date(),
  };

  try {
    if (existing.length > 0) {
      console.log("[Facebook OAuth] Updating existing connection");
      await db.update(socialConnections)
        .set(connectionData)
        .where(eq(socialConnections.id, existing[0].id));
    } else {
      console.log("[Facebook OAuth] Creating new connection");
      await db.insert(socialConnections).values(connectionData);
    }
    console.log("[Facebook OAuth] Connection saved successfully");
  } catch (dbError) {
    console.error("[Facebook OAuth] Database error:", dbError);
    throw dbError;
  }
}

export async function getSocialConnections(req: Request, res: Response) {
  try {
    const userId = (req as any).user?.claims?.sub;
    if (!userId) {
      return res.status(401).json({ error: "No autenticado" });
    }

    const connections = await db.select()
      .from(socialConnections)
      .where(eq(socialConnections.userId, userId));

    const result = {
      instagram: null as any,
      facebook: null as any,
    };

    for (const conn of connections) {
      const isExpired = conn.accessTokenExpiresAt && new Date() > conn.accessTokenExpiresAt;
      
      result[conn.platform] = {
        connected: true,
        username: conn.platformUsername,
        pageName: conn.pageName,
        connectedAt: conn.connectedAt,
        isExpired,
      };
    }

    res.json(result);
  } catch (error) {
    console.error("Error fetching social connections:", error);
    res.status(500).json({ error: "Error al obtener conexiones" });
  }
}

export async function disconnectSocial(req: Request, res: Response) {
  try {
    const userId = (req as any).user?.claims?.sub;
    const platform = req.path.includes("instagram") ? "instagram" : "facebook";

    if (!userId) {
      return res.status(401).json({ error: "No autenticado" });
    }

    await db.delete(socialConnections)
      .where(and(
        eq(socialConnections.userId, userId),
        eq(socialConnections.platform, platform)
      ));

    res.json({ success: true });
  } catch (error) {
    console.error("Error disconnecting social:", error);
    res.status(500).json({ error: "Error al desconectar" });
  }
}
