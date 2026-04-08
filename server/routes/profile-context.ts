import type { Express, Request, Response } from "express";
import { and, desc, eq } from "drizzle-orm";
import { isAuthenticated, verifyCsrfToken } from "../middleware/auth";
import { db } from "../db";
import { socialConnections } from "../../shared/models/auth";
import { businessMemory } from "../memory";
import type { ProfileContextData } from "../utils/profile-context";
import { getActiveProfileContext } from "../utils/profile-context";

function getUserId(req: Request): string | null {
  return (req as any).user?.claims?.sub || (req as any).session?.user?.id || null;
}

function normalizeContextInput(input: Partial<ProfileContextData>): Partial<ProfileContextData> {
  const cleanText = (value: unknown) => (typeof value === "string" ? value.trim() : undefined);
  const cleanGoals = Array.isArray(input.goals)
    ? input.goals.map((g) => String(g).trim()).filter(Boolean)
    : undefined;

  const normalized: Partial<ProfileContextData> = {
    businessType: cleanText(input.businessType),
    businessDescription: cleanText(input.businessDescription),
    targetAudience: cleanText(input.targetAudience),
    goals: cleanGoals,
    brandTone: cleanText(input.brandTone),
    ctaPreference: cleanText(input.ctaPreference),
    productsServices: cleanText(input.productsServices),
    differentiators: cleanText(input.differentiators),
    keywords: cleanText(input.keywords),
    extraInstructions: cleanText(input.extraInstructions),
  };

  return Object.fromEntries(
    Object.entries(normalized).filter(([, value]) => value !== undefined)
  ) as Partial<ProfileContextData>;
}

export function registerProfileContextRoutes(app: Express) {
  app.get("/api/profile-context/active", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const active = await getActiveProfileContext(userId);
      if (!active) {
        return res.status(404).json({
          error: "No hay perfil activo",
          message: "Conecta una página de Facebook o Instagram para definir contexto por perfil.",
        });
      }

      return res.json({
        success: true,
        activeProfile: {
          platform: active.platform,
          pageId: active.pageId,
          pageName: active.pageName,
        },
        context: active.context,
      });
    } catch (error) {
      console.error("[Profile Context] Error fetching active context:", error);
      return res.status(500).json({ error: "Error al obtener contexto del perfil activo" });
    }
  });

  app.put("/api/profile-context/active", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const active = await getActiveProfileContext(userId);
      if (!active) {
        return res.status(404).json({
          error: "No hay perfil activo",
          message: "Conecta una página de Facebook o Instagram antes de guardar contexto.",
        });
      }

      const [connection] = await db
        .select()
        .from(socialConnections)
        .where(
          and(
            eq(socialConnections.userId, userId),
            eq(socialConnections.platform, active.platform),
            eq(socialConnections.pageId, active.pageId)
          )
        )
        .orderBy(desc(socialConnections.updatedAt))
        .limit(1);

      if (!connection) {
        return res.status(404).json({ error: "Conexión activa no encontrada" });
      }

      const input = normalizeContextInput(req.body || {});
      const currentMetadata = (connection.metadata as Record<string, any> | null) || {};
      const currentPageContexts = (currentMetadata.pageContexts as Record<string, ProfileContextData> | undefined) || {};
      const mergedContext: ProfileContextData = {
        ...(currentPageContexts[active.pageId] || {}),
        ...input,
      };

      const updatedMetadata = {
        ...currentMetadata,
        pageContexts: {
          ...currentPageContexts,
          [active.pageId]: mergedContext,
        },
      };

      await db
        .update(socialConnections)
        .set({
          metadata: updatedMetadata,
          updatedAt: new Date(),
        })
        .where(eq(socialConnections.id, connection.id));

      // Sincronizar el business profile base para mantener consistencia en módulos legacy.
      const profile = await businessMemory.getProfile(userId);
      await businessMemory.upsertProfile(userId, {
        businessName: active.pageName,
        businessType: mergedContext.businessType || profile?.businessType || "general",
        businessDescription: mergedContext.businessDescription || profile?.businessDescription || "",
        targetAudience: mergedContext.targetAudience || profile?.targetAudience || "",
        brandTone: mergedContext.brandTone || profile?.brandTone || "",
        ctaPreference: mergedContext.ctaPreference || profile?.ctaPreference || "",
        goals: mergedContext.goals || profile?.goals || [],
      });

      return res.json({
        success: true,
        activeProfile: {
          platform: active.platform,
          pageId: active.pageId,
          pageName: active.pageName,
        },
        context: mergedContext,
      });
    } catch (error) {
      console.error("[Profile Context] Error saving active context:", error);
      return res.status(500).json({ error: "Error al guardar contexto del perfil activo" });
    }
  });
}
