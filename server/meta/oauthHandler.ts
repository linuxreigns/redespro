import { Request, Response } from "express";
import crypto from "crypto";
import { db } from "../db";
import { socialConnections } from "../../shared/models/auth";
import { eq, and } from "drizzle-orm";
import { encryptToken } from "../utils/encryption";

const META_APP_ID = process.env.META_APP_ID!;
const META_APP_SECRET = process.env.META_APP_SECRET!;

const GRAPH_API_VERSION = "v21.0"; // Stable version as of 2026
const GRAPH_API_BASE = `https://graph.facebook.com/${GRAPH_API_VERSION}`;

function getRedirectUri(req: Request, platform: "instagram" | "facebook") {
  // Use PUBLIC_DOMAIN if set (production), otherwise derive from request
  const publicDomain = process.env.PUBLIC_DOMAIN;
  
  if (publicDomain) {
    // Production: use configured domain
    return `${publicDomain}/api/auth/${platform}/callback`;
  }
  
  // Development or fallback: derive from request
  const isDev = process.env.NODE_ENV !== "production" || 
                req.hostname === "localhost" || 
                req.hostname === "127.0.0.1";
  
  const protocol = isDev ? "http" : (req.headers["x-forwarded-proto"] || "https");
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  
  const redirectUri = `${protocol}://${host}/api/auth/${platform}/callback`;
  console.log("[OAuth] Calculated redirect URI:", redirectUri, "(isDev:", isDev, ")");
  
  return redirectUri;
}

export function getMetaAuthUrl(req: Request, res: Response) {
  console.log("[Meta OAuth] getMetaAuthUrl called for path:", req.path);
  const platform = req.path.includes("instagram") ? "instagram" : "facebook";
  const redirectUri = getRedirectUri(req, platform);
  console.log("[Meta OAuth] Platform:", platform);
  console.log("[Meta OAuth] Redirect URI:", redirectUri);

  // Validate required environment variables
  if (!META_APP_ID || !META_APP_SECRET) {
    console.error("[Meta OAuth] Missing Meta credentials");
    return res.redirect(`/conectar-redes?error=Configuración incompleta. Contacta al administrador.`);
  }

  // EXACT SCOPES for Instagram Graph API - comma separated, no spaces
  // These scopes enable: publishing, insights, and page management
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

  console.log("[Meta OAuth] Scopes requested:", scopes.join(","));

  const nonce = crypto.randomUUID();
  const stateData = {
    platform,
    nonce,
    timestamp: Date.now(),
  };
  const state = Buffer.from(JSON.stringify(stateData)).toString("base64url");

  const session = (req as any).session;
  if (session) {
    session.oauthState = { nonce, timestamp: Date.now(), platform };
    console.log("[Meta OAuth] Saved oauthState to session for platform:", platform);
  } else {
    console.error("[Meta OAuth] No session available");
    return res.redirect(`/conectar-redes?error=Error de sesión. Intenta de nuevo.`);
  }

  const authUrl = new URL(`https://www.facebook.com/${GRAPH_API_VERSION}/dialog/oauth`);
  authUrl.searchParams.set("client_id", META_APP_ID);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("scope", scopes.join(","));
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("response_type", "code");
  // Force re-authorization to refresh permissions
  authUrl.searchParams.set("auth_type", "reauthorize");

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

  // Handle OAuth errors from Facebook
  if (error) {
    const errorCode = error as string;
    const errorDesc = error_description ? (error_description as string) : "";
    
    console.error("[Meta OAuth] Facebook OAuth error:", errorCode, errorDesc);
    
    // Map common Facebook OAuth errors to user-friendly messages
    const errorMessages: Record<string, string> = {
      "access_denied": "Permisos denegados. Por favor acepta los permisos para conectar tu cuenta.",
      "invalid_scope": "Permisos inválidos. La aplicación necesita permisos adicionales.",
      "redirect_uri_mismatch": "Error de configuración. La URL de redirección no coincide.",
      "invalid_request": "Solicitud inválida. Intenta de nuevo.",
    };
    
    const userMessage = errorMessages[errorCode] || errorDesc || "Error de autenticación";
    return res.redirect(`/conectar-redes?error=${encodeURIComponent(userMessage)}`);
  }

  if (!code || !state) {
    console.error("[Meta OAuth] Missing code or state. Code:", !!code, "State:", !!state);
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

    // Parse state parameter
    let stateData: { nonce?: string; timestamp?: number; platform?: string } = {};
    try {
      stateData = JSON.parse(Buffer.from(state as string, "base64url").toString("utf-8"));
      console.log("[Meta OAuth] State decoded:", stateData);
    } catch (parseError) {
      console.error("[Meta OAuth] Failed to parse state:", parseError);
      return res.redirect("/conectar-redes?error=Estado inválido");
    }

    // Validate state matches
    if (!storedState || storedState.nonce !== stateData.nonce) {
      console.error("[Meta OAuth] OAuth state mismatch - possible CSRF attack");
      console.error("[Meta OAuth] Stored state:", storedState);
      console.error("[Meta OAuth] State data nonce:", stateData.nonce);
      return res.redirect("/conectar-redes?error=Solicitud inválida. Por favor intenta de nuevo.");
    }

    // Validate state hasn't expired (10 minutes)
    const stateAge = Date.now() - (stateData.timestamp || 0);
    if (stateAge > 10 * 60 * 1000) {
      console.error("[Meta OAuth] State expired. Age:", stateAge, "ms");
      return res.redirect("/conectar-redes?error=La solicitud expiró. Por favor intenta de nuevo.");
    }

    // Validate platform matches
    if (stateData.platform && stateData.platform !== platform) {
      console.error("[Meta OAuth] Platform mismatch. Expected:", platform, "Got:", stateData.platform);
      return res.redirect("/conectar-redes?error=Plataforma inválida");
    }

    // Clear the state to prevent replay attacks
    delete session.oauthState;

    const redirectUri = getRedirectUri(req, platform);
    console.log("[Meta OAuth] Using redirect URI:", redirectUri);

    // Exchange code for short-lived token
    console.log("[Meta OAuth] Exchanging code for token...");
    const tokenResponse = await fetch(`${GRAPH_API_BASE}/oauth/access_token?` + new URLSearchParams({
      client_id: META_APP_ID,
      client_secret: META_APP_SECRET,
      redirect_uri: redirectUri,
      code: code as string
    }));

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json();
      console.error("[Meta OAuth] Token exchange error:", errorData);
      throw new Error(errorData.error?.message || "Error al obtener token");
    }

    const tokenData = await tokenResponse.json();
    const shortLivedToken = tokenData.access_token;
    console.log("[Meta OAuth] Got short-lived token");

    // Exchange for long-lived token
    console.log("[Meta OAuth] Exchanging for long-lived token...");
    const longLivedResponse = await fetch(`${GRAPH_API_BASE}/oauth/access_token?` + new URLSearchParams({
      grant_type: "fb_exchange_token",
      client_id: META_APP_ID,
      client_secret: META_APP_SECRET,
      fb_exchange_token: shortLivedToken
    }));

    if (!longLivedResponse.ok) {
      const errorData = await longLivedResponse.json();
      console.error("[Meta OAuth] Long-lived token error:", errorData);
      throw new Error(errorData.error?.message || "Error al extender token");
    }

    const longLivedData = await longLivedResponse.json();
    const accessToken = longLivedData.access_token;
    const expiresIn = longLivedData.expires_in || 5184000;
    console.log("[Meta OAuth] Got long-lived token, expires in:", expiresIn, "seconds");

    // Get user info
    const meResponse = await fetch(`${GRAPH_API_BASE}/me?fields=id,name&access_token=${accessToken}`);
    if (!meResponse.ok) {
      throw new Error("Error al obtener información del usuario");
    }
    const meData = await meResponse.json();
    console.log("[Meta OAuth] User info:", meData.name);

    // Save connection based on platform
    if (platform === "instagram") {
      await saveInstagramConnection(userId, accessToken, expiresIn, meData);
    } else {
      await saveFacebookConnection(userId, accessToken, expiresIn, meData);
    }

    console.log("[Meta OAuth] Connection saved successfully, redirecting to success page");
    res.redirect(`/conectar-redes?success=${platform}`);
  } catch (error: any) {
    console.error("[Meta OAuth] Callback error:", error);
    console.error("[Meta OAuth] Error stack:", error.stack);
    console.error("[Meta OAuth] Error response:", error.response?.data);
    
    const errorMessage = error.message || "Error de conexión";

    // Provide more specific error messages for common issues
    let userMessage = errorMessage;
    if (errorMessage.includes("pages_show_list")) {
      userMessage = "No se encontraron páginas de Facebook. Asegúrate de ser administrador de al menos una página.";
    } else if (errorMessage.includes("instagram_basic")) {
      userMessage = "No se encontró cuenta de Instagram. Asegúrate de tener una cuenta profesional vinculada a Facebook.";
    } else if (errorMessage.includes("instagram_business_account")) {
      userMessage = "No hay cuenta de Instagram Business vinculada a esta página de Facebook.";
    }

    res.redirect(`/conectar-redes?error=${encodeURIComponent(userMessage)}`);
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

  // Step 1: Get user's permissions to verify what we have
  const permissionsResponse = await fetch(
    `${GRAPH_API_BASE}/me/permissions?access_token=${accessToken}`
  );
  const permissionsData = await permissionsResponse.json();
  console.log("[Facebook OAuth] User permissions:", JSON.stringify(permissionsData, null, 2));

  // Step 2: Get basic user info
  const userInfoResponse = await fetch(
    `${GRAPH_API_BASE}/me?fields=id,name,email&access_token=${accessToken}`
  );
  const userInfoData = await userInfoResponse.json();
  console.log("[Facebook OAuth] User info:", JSON.stringify(userInfoData, null, 2));

  // Step 3: Get pages - we can read pages with just pages_show_list
  console.log("[Facebook OAuth] Fetching pages...");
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

  // Step 4: Try to get pages_manage_posts permission by re-authorizing with the page token
  // This is needed to publish posts to the page
  if (page.access_token) {
    try {
      console.log("[Facebook OAuth] Checking page permissions...");
      const pagePermissionsResponse = await fetch(
        `${GRAPH_API_BASE}/${page.id}/roles?access_token=${page.access_token}`
      );
      if (pagePermissionsResponse.ok) {
        const pagePermissionsData = await pagePermissionsResponse.json();
        console.log("[Facebook OAuth] Page roles:", JSON.stringify(pagePermissionsData, null, 2));
        
        // If user is admin, we can use the page access token for posting
        // No need to explicitly request pages_manage_posts during OAuth
        console.log("[Facebook OAuth] User has access to page, can use page token for posting");
      }
    } catch (err) {
      console.log("[Facebook OAuth] Could not check page roles, but continuing with basic connection");
    }
  }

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
    metadata: { 
      allPages: pagesData.data.map((p: any) => ({ id: p.id, name: p.name })),
      permissions: permissionsData.data?.map((p: any) => p.status === 'granted' ? p.permission : null).filter(Boolean),
    },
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
