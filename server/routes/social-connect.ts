/**
 * Social Connection Routes - Simplified
 * 
 * Un solo lugar para conectar Instagram y Facebook.
 * Sin wizards complejos, sin duplicación.
 */

import type { Express, Request, Response } from "express";
import axios from "axios";
import { isAuthenticated, verifyCsrfToken } from "../middleware/auth";
import { db } from "../db";
import { socialConnections } from "../../shared/models/auth";
import { eq, and } from "drizzle-orm";
import { decryptToken, encryptToken } from "../utils/encryption";
import { businessMemory, strategyMemory } from "../memory";

const GRAPH_API_VERSION = "v21.0";
const GRAPH_API_BASE = `https://graph.facebook.com/${GRAPH_API_VERSION}`;
const META_APP_ID = process.env.META_APP_ID!;
const META_APP_SECRET = process.env.META_APP_SECRET!;
const META_PAGE_MANAGEMENT_TASKS = ["MANAGE", "CREATE_CONTENT", "MODERATE", "ADVERTISE"] as const;
type Platform = "instagram" | "facebook";

interface MetaPermission {
  permission: string;
  status: string;
}

interface MetaPage {
  id: string;
  name: string;
  access_token?: string;
  tasks?: string[];
  instagram_business_account?: {
    id: string;
    username?: string;
  };
}

interface MetaBusiness {
  id: string;
  name?: string;
}

interface PageOption {
  id: string;
  name: string;
  selected: boolean;
  hasInstagram: boolean;
  instagramUsername?: string;
}

interface StoredPageMeta {
  id: string;
  name: string;
  hasInstagram?: boolean;
  instagramUsername?: string;
}

function getUserId(req: Request): string | null {
  const fromReqUser = (req as any).user?.claims?.sub;
  const fromSession = (req as any).session?.user?.id;
  return fromReqUser || fromSession || null;
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const responseMessage =
      (error.response?.data as { error?: { message?: string } } | undefined)?.error?.message;

    return responseMessage || error.message || "Error de conexión";
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Error de conexión";
}

function getRequiredPermissions(platform: Platform): string[] {
  if (platform === "instagram") {
    return [
      "public_profile",
      "instagram_basic",
      "instagram_content_publish",
      "instagram_manage_insights",
      "pages_show_list",
      "pages_read_engagement",
      "pages_manage_posts",
    ];
  }

  return ["public_profile", "pages_show_list", "pages_read_engagement", "pages_manage_posts"];
}

function getRequestedPermissions(platform: Platform): string[] {
  // Mantener solo scopes validados para este flujo de Facebook Login.
  // Scopes adicionales no soportados en esta configuración (ej. pages_manage_metadata)
  // provocan "Invalid Scopes" y bloquean el OAuth antes de autorizar.
  const optionalScopes = ["business_management"];
  return Array.from(new Set([...getRequiredPermissions(platform), ...optionalScopes]));
}

function missingPermissionsMessage(platform: Platform, missing: string[]): string {
  const missingList = missing.join(", ");
  if (platform === "instagram") {
    return `Faltan permisos de Meta para Instagram (${missingList}). Reautoriza y acepta todos los permisos solicitados.`;
  }
  return `Faltan permisos de Meta para Facebook (${missingList}). Reautoriza y acepta todos los permisos solicitados.`;
}

function getManagedPages(pages: MetaPage[]): MetaPage[] {
  return pages.filter((page) => {
    if (!Array.isArray(page.tasks) || page.tasks.length === 0) {
      return true;
    }
    return page.tasks.some((task) =>
      META_PAGE_MANAGEMENT_TASKS.includes(task as (typeof META_PAGE_MANAGEMENT_TASKS)[number])
    );
  });
}

function uniqPages(pages: MetaPage[]): MetaPage[] {
  const seen = new Set<string>();
  const result: MetaPage[] = [];
  for (const page of pages) {
    if (!page?.id || seen.has(page.id)) continue;
    seen.add(page.id);
    result.push(page);
  }
  return result;
}

async function getAccessiblePages(accessToken: string): Promise<MetaPage[]> {
  try {
    const meAccountsResponse = await axios.get(`${GRAPH_API_BASE}/me/accounts`, {
      params: {
        fields: "id,name,access_token,tasks,instagram_business_account{id,username}",
        access_token: accessToken,
      },
    });

    const meAccountsPages = (meAccountsResponse.data?.data || []) as MetaPage[];
    if (meAccountsPages.length > 0) {
      console.log("[Social Connect][pages] source=me/accounts count=", meAccountsPages.length);
      return uniqPages(meAccountsPages);
    }
  } catch (error) {
    console.log("[Social Connect][pages] me/accounts failed:", getErrorMessage(error));
  }

  // Fallback para activos administrados en Business Manager.
  let businesses: MetaBusiness[] = [];
  try {
    const businessesResponse = await axios.get(`${GRAPH_API_BASE}/me/businesses`, {
      params: {
        fields: "id,name",
        access_token: accessToken,
      },
    });
    businesses = (businessesResponse.data?.data || []) as MetaBusiness[];
  } catch (error) {
    // No bloquear el flujo por permisos de Business Manager fallback.
    console.log("[Social Connect][pages] me/businesses failed:", getErrorMessage(error));
  }

  const businessPages: MetaPage[] = [];

  for (const business of businesses) {
    try {
      const ownedPagesResponse = await axios.get(`${GRAPH_API_BASE}/${business.id}/owned_pages`, {
        params: {
          fields: "id,name,access_token,tasks,instagram_business_account{id,username}",
          access_token: accessToken,
        },
      });
      const pages = (ownedPagesResponse.data?.data || []) as MetaPage[];
      if (pages.length > 0) {
        console.log("[Social Connect][pages] source=owned_pages business=", business.id, "count=", pages.length);
      }
      businessPages.push(...pages);
    } catch (error) {
      console.log("[Social Connect][pages] owned_pages lookup failed for business", business.id, getErrorMessage(error));
    }
  }

  const allPages = uniqPages(businessPages);
  console.log("[Social Connect][pages] source=business_fallback count=", allPages.length);
  return allPages;
}

async function hasBusinessManagementAccess(accessToken: string): Promise<boolean> {
  try {
    await axios.get(`${GRAPH_API_BASE}/me/businesses`, {
      params: {
        fields: "id",
        limit: 1,
        access_token: accessToken,
      },
    });
    return true;
  } catch (error) {
    if (getErrorMessage(error).includes("Missing Permission")) {
      return false;
    }
    return false;
  }
}

async function runMetaPreflight(platform: Platform, accessToken: string) {
  const permissionsResponse = await axios.get(`${GRAPH_API_BASE}/me/permissions`, {
    params: { access_token: accessToken },
  });

  const permissions = (permissionsResponse.data?.data || []) as MetaPermission[];
  const grantedPermissions = permissions
    .filter((item) => item.status === "granted")
    .map((item) => item.permission);
  const declinedPermissions = permissions
    .filter((item) => item.status !== "granted")
    .map((item) => ({ permission: item.permission, status: item.status }));

  const requiredPermissions = getRequiredPermissions(platform);
  const missingPermissions = requiredPermissions.filter((permission) => !grantedPermissions.includes(permission));

  console.log("[Social Connect][preflight] permissions", {
    platform,
    requiredPermissions,
    grantedPermissions,
    declinedPermissions,
    missingPermissions,
  });

  if (missingPermissions.length > 0) {
    throw new Error(missingPermissionsMessage(platform, missingPermissions));
  }

  const pages = await getAccessiblePages(accessToken);
  if (pages.length === 0) {
    const businessManagementAvailable = await hasBusinessManagementAccess(accessToken);
    if (!businessManagementAvailable) {
      throw new Error(
        "Permiso business_management pendiente de aprobación en Meta App Review. Para pruebas ahora, conecta con un perfil que tenga Facebook access directo a la página (visible en /me/accounts)."
      );
    }
    throw new Error(
      "No se encontraron páginas de Facebook para este usuario/token. Verifica Facebook access (no solo task access) y que la página esté asignada en el Business correcto."
    );
  }

  const managedPages = getManagedPages(pages);
  if (managedPages.length === 0) {
    throw new Error(
      "Tu usuario no tiene rol de administrador/editor en ninguna página. Solicita permisos de administración en Facebook Page."
    );
  }

  if (platform === "instagram") {
    const pageWithInstagram = managedPages.find((page) => page.instagram_business_account);
    if (!pageWithInstagram) {
      throw new Error(
        "Se encontraron páginas, pero ninguna tiene Instagram Business vinculado. Vincula tu cuenta de Instagram profesional a una página de Facebook."
      );
    }
  }

  return {
    grantedPermissions,
    declinedPermissions,
    missingPermissions,
    pagesCount: pages.length,
    managedPagesCount: managedPages.length,
  };
}

/**
 * GET /api/social-connect/start
 * Inicia el flujo OAuth para conectar Instagram o Facebook
 * Query params: platform (instagram | facebook)
 */
async function startConnection(req: Request, res: Response) {
  try {
    const userId = getUserId(req);
    const platform = req.query.platform as "instagram" | "facebook";

    if (!userId) {
      return res.status(401).json({ error: "Debes iniciar sesión" });
    }

    if (!platform || !["instagram", "facebook"].includes(platform)) {
      return res.status(400).json({ error: "Plataforma no válida" });
    }

    // Generar state para CSRF
    const crypto = await import("crypto");
    const state = crypto.randomUUID();
    const session = (req as any).session;
    
    if (session) {
      session.socialConnectState = {
        state,
        userId,
        platform,
        timestamp: Date.now(),
      };

      await new Promise<void>((resolve, reject) => {
        session.save((err: unknown) => {
          if (err) {
            reject(err);
            return;
          }

          resolve();
        });
      });
    } else {
      return res.status(500).json({ error: "Error de sesión" });
    }

    // Configurar scopes
    const scopes = getRequestedPermissions(platform).join(",");

    // Construir URL de OAuth
    const redirectUri = `${process.env.PUBLIC_DOMAIN || "http://localhost:5000"}/api/social-connect/callback`;
    const authUrl = new URL("https://www.facebook.com/v21.0/dialog/oauth");
    authUrl.searchParams.set("client_id", META_APP_ID);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("scope", scopes);
    authUrl.searchParams.set("state", state);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("auth_type", "reauthorize"); // Forzar re-autorización

    if (process.env.NODE_ENV === "development") {
      console.log(`[Social Connect] Starting ${platform} connection for user ${userId}`);
    }

    res.json({
      success: true,
      authUrl: authUrl.toString(),
      platform,
    });
  } catch (error: any) {
    console.error("[Social Connect] Start error:", error);
    res.status(500).json({ 
      error: "Error al iniciar conexión",
      details: error.message 
    });
  }
}

/**
 * GET /api/social-connect/callback
 * Maneja el callback de OAuth después de que el usuario autoriza
 */
async function handleCallback(req: Request, res: Response) {
  try {
    const { code, state, error: oauthError } = req.query;

    console.log("[Social Connect] Callback received:", {
      hasCode: !!code,
      hasState: !!state,
      hasError: !!oauthError,
    });

    // Manejar errores de OAuth
    if (oauthError) {
      const errorCode = oauthError as string;
      const errorDesc = (req.query.error_description as string) || "Error desconocido";

      console.error("[Social Connect] OAuth error:", errorCode, errorDesc);

      const errorMessages: Record<string, string> = {
        "access_denied": "No se otorgaron los permisos. Por favor acepta los permisos para conectar tu cuenta.",
        "redirect_uri_mismatch": "Error de configuración. Contacta al soporte.",
      };

      const userMessage = errorMessages[errorCode] || errorDesc;
      return res.redirect(`/conectar-redes?error=${encodeURIComponent(userMessage)}`);
    }

    if (!code || !state) {
      console.error("[Social Connect] Missing code or state");
      return res.redirect("/conectar-redes?error=Faltan datos de autorización");
    }

    // Verificar state (CSRF)
    const session = (req as any).session;
    const storedState = session?.socialConnectState;

    const userId = (req as any).user?.claims?.sub || storedState?.userId;

    if (!storedState || storedState.state !== state) {
      console.error("[Social Connect] State mismatch - possible CSRF");
      return res.redirect("/conectar-redes?error=Sesión inválida");
    }

    // Verificar expiry (10 minutos)
    const stateAge = Date.now() - storedState.timestamp;
    if (stateAge > 10 * 60 * 1000) {
      console.error("[Social Connect] State expired");
      return res.redirect("/conectar-redes?error=La solicitud expiró");
    }

    const platform = storedState.platform as "instagram" | "facebook";
    if (session?.socialConnectState) {
      delete session.socialConnectState;
      await new Promise<void>((resolve) => {
        session.save(() => resolve());
      });
    }

    if (!userId) {
      console.error("[Social Connect] Missing userId in callback session");
      return res.redirect("/conectar-redes?error=No se pudo recuperar tu sesión. Intenta de nuevo.");
    }

    console.log(`[Social Connect] Processing ${platform} connection for user ${userId}`);

    // Intercambiar código por token
    const redirectUri = `${process.env.PUBLIC_DOMAIN || "http://localhost:5000"}/api/social-connect/callback`;

    console.log("[Social Connect] Exchanging code for token...");
    console.log("[Social Connect] Params:", {
      client_id: META_APP_ID,
      redirect_uri: redirectUri,
      code: (code as string).slice(0, 10) + "...",
    });
    const tokenResponse = await axios.get(`${GRAPH_API_BASE}/oauth/access_token`, {
      params: {
        client_id: META_APP_ID,
        client_secret: META_APP_SECRET,
        redirect_uri: redirectUri,
        code: code as string,
      },
    });
    console.log("[Social Connect] Token response OK, has access_token:", !!tokenResponse.data.access_token);

    const shortLivedToken = tokenResponse.data.access_token;

    // Obtener token de larga duración (60 días)
    console.log("[Social Connect] Getting long-lived token...");
    const longLivedResponse = await axios.get(`${GRAPH_API_BASE}/oauth/access_token`, {
      params: {
        grant_type: "fb_exchange_token",
        client_id: META_APP_ID,
        client_secret: META_APP_SECRET,
        fb_exchange_token: shortLivedToken,
      },
    });

    const longLivedToken = longLivedResponse.data.access_token;
    const expiresIn = longLivedResponse.data.expires_in || 5184000;

    console.log("[Social Connect] Got long-lived token, expires in:", expiresIn, "seconds");

    const preflight = await runMetaPreflight(platform, longLivedToken);
    console.log("[Social Connect][preflight] OK", {
      platform,
      grantedPermissions: preflight.grantedPermissions,
      declinedPermissions: preflight.declinedPermissions,
      pagesCount: preflight.pagesCount,
      managedPagesCount: preflight.managedPagesCount,
    });

    // Obtener info del usuario
    const meResponse = await axios.get(`${GRAPH_API_BASE}/me`, {
      params: {
        fields: "id,name",
        access_token: longLivedToken,
      },
    });

    console.log("[Social Connect] Facebook user:", meResponse.data.name);

    // Guardar conexión según plataforma
    if (platform === "instagram") {
      await saveInstagramConnection(userId, longLivedToken, expiresIn, meResponse.data);
    } else {
      await saveFacebookConnection(userId, longLivedToken, expiresIn, meResponse.data);
    }

    console.log("[Social Connect] Connection saved successfully");
    if ((req as any).session) {
      (req as any).session.socialConnectLastDiagnostic = null;
    }
    res.redirect(`/conectar-redes?success=${platform}`);
  } catch (error: any) {
    console.error("[Social Connect] Error object:", error);
    console.error("[Social Connect] Error message:", getErrorMessage(error));
    console.error("[Social Connect] Response status:", axios.isAxiosError(error) ? error.response?.status : undefined);
    console.error("[Social Connect] Response data:", axios.isAxiosError(error) ? error.response?.data : undefined);

    let userMessage = getErrorMessage(error);

    // Mensajes de error amigables
    if (error.message?.includes("pages_show_list")) {
      userMessage = "No se encontraron páginas de Facebook. Asegúrate de ser administrador de al menos una página.";
  } else if (error.message?.includes("instagram_basic")) {
      userMessage = "No se encontró Instagram. Asegúrate de tener una cuenta profesional vinculada a Facebook.";
  } else if (error.message?.includes("instagram_business_account")) {
      userMessage = "No hay Instagram Business vinculado a esta página de Facebook.";
  } else if (error.message?.includes("business_management")) {
      userMessage = "Permiso business_management pendiente de aprobación. Para pruebas, usa un perfil con Facebook access directo a la página y vuelve a autorizar.";
  } else if (error.message?.includes("Missing Permission")) {
      userMessage = "Meta rechazó permisos de acceso a páginas. Reautoriza la app y confirma acceso de Facebook Page para tu perfil.";
  }

    if ((req as any).session) {
      (req as any).session.socialConnectLastDiagnostic = {
        message: userMessage,
        at: new Date().toISOString(),
      };
    }

    res.redirect(`/conectar-redes?error=${encodeURIComponent(userMessage)}`);
  }
}

/**
 * GET /api/social-connect/diagnose
 * Ejecuta diagnóstico rápido de permisos y acceso a páginas con tokens guardados.
 */
async function diagnoseMeta(req: Request, res: Response) {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "No autenticado" });
    }

    const platformFilter = req.query.platform as Platform | undefined;
    if (platformFilter && !["instagram", "facebook"].includes(platformFilter)) {
      return res.status(400).json({ error: "Plataforma no válida" });
    }

    const whereClause = platformFilter
      ? and(eq(socialConnections.userId, userId), eq(socialConnections.platform, platformFilter))
      : eq(socialConnections.userId, userId);

    const connections = await db.select().from(socialConnections).where(whereClause);

    if (connections.length === 0) {
      const lastDiagnostic = (req as any).session?.socialConnectLastDiagnostic || null;
      return res.json({
        success: false,
        error: "No hay conexiones guardadas para diagnosticar.",
        hint: "Conecta una red social y vuelve a ejecutar el diagnóstico.",
        lastDiagnostic,
      });
    }

    const results = [];
    for (const connection of connections) {
      const token = decryptToken(connection.accessToken);
      try {
        const preflight = await runMetaPreflight(connection.platform, token);
        results.push({
          platform: connection.platform,
          ok: true,
          pagesCount: preflight.pagesCount,
          managedPagesCount: preflight.managedPagesCount,
          missingPermissions: preflight.missingPermissions,
        });
      } catch (error) {
        results.push({
          platform: connection.platform,
          ok: false,
          message: getErrorMessage(error),
        });
      }
    }

    console.log("[Social Connect][diagnose] Result", {
      userId,
      platformFilter: platformFilter || "all",
      checked: results.length,
      failures: results.filter((r) => !r.ok).length,
    });

    res.json({
      success: results.some((result) => result.ok),
      userId,
      checked: results.length,
      results,
    });
  } catch (error) {
    console.error("[Social Connect][diagnose] Error:", error);
    res.status(500).json({ error: "Error al ejecutar diagnóstico de Meta" });
  }
}

async function getConnectionByPlatform(userId: string, platform: Platform) {
  const rows = await db
    .select()
    .from(socialConnections)
    .where(and(eq(socialConnections.userId, userId), eq(socialConnections.platform, platform)))
    .limit(1);

  return rows[0] || null;
}

async function resolvePageAccessToken(userAccessToken: string, page: MetaPage): Promise<string> {
  if (page.access_token) {
    return page.access_token;
  }

  const pageTokenResponse = await axios.get(`${GRAPH_API_BASE}/${page.id}`, {
    params: {
      fields: "access_token",
      access_token: userAccessToken,
    },
  });

  const pageAccessToken = pageTokenResponse.data?.access_token;
  if (!pageAccessToken) {
    throw new Error("No se pudo obtener el token de acceso de la página seleccionada.");
  }

  return pageAccessToken;
}

/**
 * GET /api/social-connect/pages
 * Lista las páginas disponibles para el token de la conexión actual.
 * Query params: platform (instagram|facebook)
 */
async function listAvailablePages(req: Request, res: Response) {
  try {
    const userId = getUserId(req);
    const platform = req.query.platform as Platform;

    if (!userId) {
      return res.status(401).json({ error: "No autenticado" });
    }

    if (!platform || !["instagram", "facebook"].includes(platform)) {
      return res.status(400).json({ error: "Plataforma no válida" });
    }

    const connection = await getConnectionByPlatform(userId, platform);
    if (!connection) {
      return res.status(404).json({ error: "No hay conexión activa para esta plataforma" });
    }

    const token = decryptToken(connection.accessToken);
    const pages = await getAccessiblePages(token);

    if (pages.length === 0) {
      const metadataPages = ((connection.metadata as Record<string, unknown> | null)?.allPages || []) as StoredPageMeta[];
      if (metadataPages.length > 0) {
        console.log("[Social Connect][pages] using metadata fallback", {
          platform,
          count: metadataPages.length,
        });
        const fallbackOptions: PageOption[] = metadataPages.map((page) => ({
          id: page.id,
          name: page.name,
          selected: page.id === connection.pageId,
          hasInstagram: !!page.hasInstagram,
          instagramUsername: page.instagramUsername,
        }));

        return res.json({
          platform,
          pages: fallbackOptions,
          source: "metadata",
        });
      }
    }

    const options: PageOption[] = pages.map((page) => ({
      id: page.id,
      name: page.name,
      selected: page.id === connection.pageId,
      hasInstagram: !!page.instagram_business_account,
      instagramUsername: page.instagram_business_account?.username,
    }));

    return res.json({
      platform,
      pages: options,
      source: "graph",
    });
  } catch (error) {
    console.error("[Social Connect][pages] list error:", error);
    return res.status(500).json({ error: "Error al listar páginas disponibles" });
  }
}

/**
 * POST /api/social-connect/:platform/select-page
 * Cambia la página conectada para Facebook o Instagram.
 * Body: { pageId: string }
 */
async function selectConnectedPage(req: Request, res: Response) {
  try {
    const userId = getUserId(req);
    const platform = req.params.platform as Platform;
    const pageId = req.body?.pageId as string | undefined;

    if (!userId) {
      return res.status(401).json({ error: "No autenticado" });
    }

    if (!platform || !["instagram", "facebook"].includes(platform)) {
      return res.status(400).json({ error: "Plataforma no válida" });
    }

    if (!pageId) {
      return res.status(400).json({ error: "pageId es requerido" });
    }

    const connection = await getConnectionByPlatform(userId, platform);
    if (!connection) {
      return res.status(404).json({ error: "No hay conexión activa para esta plataforma" });
    }

    const userAccessToken = decryptToken(connection.accessToken);
    const pages = await getAccessiblePages(userAccessToken);
    const selectedPage = pages.find((page) => page.id === pageId);
    const previousPageId = connection.pageId || null;
    const previousPageName = connection.pageName || null;
    const hasPageChanged = previousPageId !== selectedPage?.id;

    if (!selectedPage) {
      return res.status(404).json({ error: "La página seleccionada no está disponible para este usuario" });
    }

    const pageAccessToken = await resolvePageAccessToken(userAccessToken, selectedPage);
    const updateData: Record<string, any> = {
      pageId: selectedPage.id,
      pageName: selectedPage.name,
      pageAccessToken: encryptToken(pageAccessToken),
      updatedAt: new Date(),
    };

    if (platform === "facebook") {
      updateData.metadata = {
        ...(connection.metadata as Record<string, any> | null),
        allPages: pages.map((p) => ({
          id: p.id,
          name: p.name,
          hasInstagram: !!p.instagram_business_account,
          instagramUsername: p.instagram_business_account?.username,
        })),
      };
    } else {
      const igAccount = selectedPage.instagram_business_account;
      if (!igAccount?.id) {
        return res.status(400).json({
          error: "La página seleccionada no tiene Instagram Business vinculado",
        });
      }

      updateData.platformUserId = igAccount.id;
      updateData.platformUsername = igAccount.username || connection.platformUsername;
      updateData.metadata = {
        ...(connection.metadata as Record<string, any> | null),
        igAccountId: igAccount.id,
        allPages: pages.map((p) => ({
          id: p.id,
          name: p.name,
          hasInstagram: !!p.instagram_business_account,
          instagramUsername: p.instagram_business_account?.username,
        })),
      };
    }

    await db
      .update(socialConnections)
      .set(updateData)
      .where(eq(socialConnections.id, connection.id));

    let strategyReset = false;

    // Al cambiar de página, archivar inmediatamente la estrategia activa para evitar
    // que el dashboard muestre estrategia de otro perfil durante la transición.
    if (hasPageChanged) {
      const activeStrategy = await strategyMemory.getActiveStrategy(userId);
      if (activeStrategy) {
        await strategyMemory.updateStrategy(activeStrategy.id, {
          status: "archived",
          notes: `${activeStrategy.notes || ""}\nArchivada automáticamente por cambio de página (${platform}) de "${previousPageName || "N/A"}" a "${selectedPage.name}" (${new Date().toISOString()}).`.trim(),
        });
        strategyReset = true;
      }
    }

    // Sincronizar contexto de negocio cuando cambia la página principal de Facebook.
    if (platform === "facebook") {
      const currentProfile = await businessMemory.getProfile(userId);
      const currentBusinessName = (currentProfile?.businessName || "").trim();
      const newBusinessName = (selectedPage.name || "").trim();

      if (newBusinessName && currentBusinessName !== newBusinessName) {
        await businessMemory.upsertProfile(userId, {
          businessName: newBusinessName,
          businessType: currentProfile?.businessType || "general",
        });
      }
    }

    return res.json({
      success: true,
      platform,
      strategyReset,
      page: {
        id: selectedPage.id,
        name: selectedPage.name,
      },
    });
  } catch (error) {
    console.error("[Social Connect][pages] select error:", error);
    return res.status(500).json({ error: "Error al cambiar la página conectada" });
  }
}

/**
 * Guarda la conexión de Instagram en la base de datos
 */
async function saveInstagramConnection(
  userId: string,
  accessToken: string,
  expiresIn: number,
  fbUser: any
) {
  console.log("[Instagram] Fetching pages with Instagram...");
  const pages = await getAccessiblePages(accessToken);
  console.log("[Instagram] Accessible pages count:", pages.length);

  if (pages.length === 0) {
    throw new Error("No se encontraron páginas de Facebook");
  }

  const pageWithInstagram = pages.find((p: any) => p.instagram_business_account);

  if (!pageWithInstagram) {
    console.error("[Instagram] No Instagram Business found on pages:", pages.map((p: any) => p.name));
    throw new Error("No se encontró Instagram Business vinculado a tus páginas");
  }

  const igAccount = pageWithInstagram.instagram_business_account;
  if (!igAccount?.id) {
    throw new Error("No se encontró información válida de Instagram Business en la página seleccionada.");
  }
  console.log("[Instagram] Found:", igAccount.username, "ID:", igAccount.id);

  // Obtener page access token
  const pageTokenResponse = await axios.get(`${GRAPH_API_BASE}/${pageWithInstagram.id}`, {
    params: {
      fields: "access_token",
      access_token: accessToken,
    },
  });

  const pageAccessToken = pageTokenResponse.data.access_token;
  if (!pageAccessToken) {
    throw new Error("No se pudo obtener el token de acceso de la página para Instagram.");
  }
  const expiresAt = new Date(Date.now() + expiresIn * 1000);

  // Verificar si ya existe conexión
  const existing = await db
    .select()
    .from(socialConnections)
    .where(
      and(
        eq(socialConnections.userId, userId),
        eq(socialConnections.platform, "instagram")
      )
    )
    .limit(1);

  const data = {
    userId,
    platform: "instagram" as const,
    platformUserId: igAccount.id,
    platformUsername: igAccount.username,
    accessToken: encryptToken(accessToken),
    accessTokenExpiresAt: expiresAt,
    pageId: pageWithInstagram.id,
    pageName: pageWithInstagram.name,
    pageAccessToken: encryptToken(pageAccessToken),
    metadata: {
      fbUserId: fbUser.id,
      fbUserName: fbUser.name,
      igAccountId: igAccount.id,
      allPages: pages.map((p) => ({
          id: p.id,
          name: p.name,
          hasInstagram: !!p.instagram_business_account,
          instagramUsername: p.instagram_business_account?.username,
        })),
    },
    updatedAt: new Date(),
  };

  if (existing.length > 0) {
    console.log("[Instagram] Updating existing connection");
    await db.update(socialConnections).set(data).where(eq(socialConnections.id, existing[0].id));
  } else {
    console.log("[Instagram] Creating new connection");
    await db.insert(socialConnections).values(data);
  }

  console.log("[Instagram] Connection saved for user:", userId);
}

/**
 * Guarda la conexión de Facebook en la base de datos
 */
async function saveFacebookConnection(
  userId: string,
  accessToken: string,
  expiresIn: number,
  fbUser: any
) {
  console.log("[Facebook] Fetching pages...");
  const pages = await getAccessiblePages(accessToken);
  console.log("[Facebook] Accessible pages count:", pages.length);

  if (pages.length === 0) {
    throw new Error("No se encontraron páginas de Facebook");
  }

  const page = pages[0]; // Usar primera página
  console.log("[Facebook] Using page:", page.name, "ID:", page.id);
  if (!page.access_token) {
    throw new Error("No se pudo obtener el token de acceso de la página para Facebook.");
  }

  const expiresAt = new Date(Date.now() + expiresIn * 1000);

  // Verificar si ya existe conexión
  const existing = await db
    .select()
    .from(socialConnections)
    .where(
      and(
        eq(socialConnections.userId, userId),
        eq(socialConnections.platform, "facebook")
      )
    )
    .limit(1);

  const data = {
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
      fbUserId: fbUser.id,
      fbUserName: fbUser.name,
      allPages: pages.map((p: any) => ({
        id: p.id,
        name: p.name,
        hasInstagram: !!p.instagram_business_account,
        instagramUsername: p.instagram_business_account?.username,
      })),
    },
    updatedAt: new Date(),
  };

  if (existing.length > 0) {
    console.log("[Facebook] Updating existing connection");
    await db.update(socialConnections).set(data).where(eq(socialConnections.id, existing[0].id));
  } else {
    console.log("[Facebook] Creating new connection");
    await db.insert(socialConnections).values(data);
  }

  console.log("[Facebook] Connection saved for user:", userId);
}

/**
 * GET /api/social-connect/status
 * Obtiene el estado de las conexiones
 */
async function getConnectionStatus(req: Request, res: Response) {
  try {
    const userId = getUserId(req);
    const sessionUserId = (req as any).session?.user?.id || null;
    const reqUserId = (req as any).user?.claims?.sub || null;

    if (!userId) {
      console.log("[Social Connect][status][debug] userId missing", {
        reqUserId,
        sessionUserId,
      });
      return res.status(401).json({ error: "No autenticado" });
    }

    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");

    const connections = await db
      .select()
      .from(socialConnections)
      .where(eq(socialConnections.userId, userId));

    console.log("[Social Connect][status][debug] status fetched", {
      userId,
      reqUserId,
      sessionUserId,
      connectionsCount: connections.length,
      platforms: connections.map((c) => c.platform),
    });

    const now = new Date();
    const result = {
      instagram: null as any,
      facebook: null as any,
    };

    for (const conn of connections) {
      const isExpired = conn.accessTokenExpiresAt && now > conn.accessTokenExpiresAt;
      result[conn.platform] = {
        connected: !isExpired,
        username: conn.platformUsername,
        pageName: conn.pageName,
        isExpired,
        expiresAt: conn.accessTokenExpiresAt,
      };
    }

    res.json(result);
  } catch (error: any) {
    console.error("[Social Connect] Status error:", error);
    res.status(500).json({ error: "Error al obtener estado" });
  }
}

/**
 * DELETE /api/social-connect/:platform
 * Desconecta una red social
 */
async function disconnectSocial(req: Request, res: Response) {
  try {
    const userId = getUserId(req);
    const platform = req.params.platform as "instagram" | "facebook";

    if (!userId) {
      return res.status(401).json({ error: "No autenticado" });
    }

    if (!platform || !["instagram", "facebook"].includes(platform)) {
      return res.status(400).json({ error: "Plataforma no válida" });
    }

    console.log(`[Social Connect] Disconnecting ${platform} for user ${userId}`);

    await db
      .delete(socialConnections)
      .where(
        and(
          eq(socialConnections.userId, userId),
          eq(socialConnections.platform, platform)
        )
      );

    console.log(`[Social Connect] ${platform} disconnected`);
    res.json({ success: true, message: "Desconectado correctamente" });
  } catch (error: any) {
    console.error("[Social Connect] Disconnect error:", error);
    res.status(500).json({ error: "Error al desconectar" });
  }
}

/**
 * Registra todas las rutas de conexión social
 */
export function registerSocialConnectRoutes(app: Express) {
  console.log("[Social Connect] Registering simplified routes");

  // Iniciar conexión
  app.get("/api/social-connect/start", isAuthenticated, startConnection);

  // Callback de OAuth (sin isAuthenticated: depende de state guardado en sesión)
  app.get("/api/social-connect/callback", handleCallback);

  // Obtener estado
  app.get("/api/social-connect/status", isAuthenticated, getConnectionStatus);

  // Listar páginas disponibles para seleccionar
  app.get("/api/social-connect/pages", isAuthenticated, listAvailablePages);

  // Diagnóstico de Meta
  app.get("/api/social-connect/diagnose", isAuthenticated, diagnoseMeta);

  // Cambiar página conectada
  app.post("/api/social-connect/:platform/select-page", verifyCsrfToken, isAuthenticated, selectConnectedPage);

  // Desconectar
  app.delete("/api/social-connect/:platform", verifyCsrfToken, isAuthenticated, disconnectSocial);

  console.log("[Social Connect] Routes registered");
}
