import type { Express, Request, Response } from "express";
import { isAuthenticated, verifyCsrfToken } from "../middleware/auth";
import { generateContent } from "../ai/contentGenerator";
import { analyzeInsights } from "../ai/insightAnalyzer";
import { generateAndStoreImage } from "../ai/imageGenerator";
import { generateContentSchema, analyzeInsightsSchema, generateImageSchema } from "../../shared/api-schemas";
import { updateSubscriptionUsage } from "../middleware/subscription-limits";
import { buildProfileContextText, getActiveProfileContext } from "../utils/profile-context";
import { db } from "../db";
import { socialConnections } from "../../shared/models/auth";
import { eq } from "drizzle-orm";
import { mediaLibraryService } from "../services/mediaLibraryService";
import { strategyMemory } from "../memory";

export function registerAIRoutes(app: Express) {
  // Content generation
  app.post("/api/ai/generate-content", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const parseResult = generateContentSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          error: "Datos inválidos", 
          details: parseResult.error.errors.map(e => ({ field: e.path.join("."), message: e.message }))
        });
      }

      const activeProfileContext = await getActiveProfileContext(userId);
      const context = activeProfileContext?.context;
      const contextText = buildProfileContextText(activeProfileContext);
      const activeStrategy = await strategyMemory.getActiveStrategy(userId);
      const strategyText = activeStrategy
        ? [
            `Pilares activos: ${activeStrategy.pillars.map((p) => `${p.name} (${p.targetPercentage}%)`).join(", ")}`,
            `Frecuencia sugerida: ${activeStrategy.postingFrequency}`,
            `Guía de tono: ${activeStrategy.toneGuidelines}`,
            `Guía visual: ${activeStrategy.visualGuidelines}`,
          ].join("\n")
        : "";

      const effectiveBusinessType =
        context?.businessType?.trim() || parseResult.data.businessType;
      const effectiveBusinessDescription = [
        context?.businessDescription?.trim(),
        parseResult.data.businessDescription,
      ]
        .filter(Boolean)
        .join(" | ");
      const effectiveObjective =
        (Array.isArray(context?.goals) && context.goals.length > 0 ? context.goals[0] : "") ||
        parseResult.data.objective;
      const effectiveTone =
        context?.brandTone?.trim() || parseResult.data.tone;

      const content = await generateContent({
        ...parseResult.data,
        businessType: effectiveBusinessType,
        businessDescription: effectiveBusinessDescription || parseResult.data.businessDescription,
        objective: effectiveObjective,
        tone: effectiveTone,
        profileContext: contextText || undefined,
        strategyContext: strategyText || undefined,
      });
      
      // Update usage tracking for AI caption generation
      if (userId) {
        await updateSubscriptionUsage(userId);
      }
      
      res.json({ content });
    } catch (error) {
      console.error("Content generation error:", error);
      res.status(500).json({ error: "Failed to generate content" });
    }
  });

  // Insights analysis
  app.post("/api/ai/analyze-insights", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      if (!process.env.OPENAI_API_KEY) {
        return res.status(503).json({
          error: "El servicio de análisis IA no está configurado. Contacta al administrador."
        });
      }

      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const parseResult = analyzeInsightsSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          error: "Datos inválidos", 
          details: parseResult.error.errors.map(e => ({ field: e.path.join("."), message: e.message }))
        });
      }

      const activeProfileContext = await getActiveProfileContext(userId);
      const context = activeProfileContext?.context;
      const contextText = buildProfileContextText(activeProfileContext);
      const activePageId = activeProfileContext?.pageId || null;

      const connections = await db
        .select({ platform: socialConnections.platform, pageId: socialConnections.pageId, pageName: socialConnections.pageName })
        .from(socialConnections)
        .where(eq(socialConnections.userId, userId));
      const facebookConn = connections.find((c) => c.platform === "facebook");
      const instagramConn = connections.find((c) => c.platform === "instagram");
      const isInstagramAligned =
        !!parseResult.data.instagram &&
        (!!activePageId ? instagramConn?.pageId === activePageId : true);
      const isFacebookAligned =
        !!parseResult.data.facebook &&
        (!!activePageId ? facebookConn?.pageId === activePageId : true);

      const effectiveBusinessType =
        context?.businessType || parseResult.data.businessType;
      const effectiveBusinessDescription = [
        context?.businessDescription,
        parseResult.data.businessDescription,
      ]
        .filter(Boolean)
        .join(" | ");

      const effectiveGoals = [
        ...(context?.goals || []),
        ...(parseResult.data.goals ? [parseResult.data.goals] : []),
      ].filter(Boolean);

      const analysis = await analyzeInsights({
        businessType: effectiveBusinessType,
        businessDescription: effectiveBusinessDescription,
        city: parseResult.data.city,
        goals: effectiveGoals.length > 0 ? effectiveGoals : undefined,
        profileContext: contextText || undefined,
        instagram: isInstagramAligned && parseResult.data.instagram
          ? {
              followers: parseResult.data.instagram.followers,
              followersChange: 0,
              reach: parseResult.data.instagram.reach,
              reachGrowth: 0,
              impressions: parseResult.data.instagram.impressions,
              profileViews: 0,
              websiteClicks: 0,
              engagementRate: parseResult.data.instagram.engagement,
              totalLikes: 0,
              totalComments: 0,
              totalShares: 0,
              totalSaved: 0,
            }
          : null,
        facebook: isFacebookAligned && parseResult.data.facebook
          ? {
              pageFollowers: parseResult.data.facebook.followers,
              pageLikes: 0,
              pageImpressions: parseResult.data.facebook.impressions,
              postEngagements: parseResult.data.facebook.engagement,
              websiteClicks: 0,
              netFansGrowth: 0,
              videoViews: 0,
              videoViewTime: 0,
            }
          : null,
      });
      res.json(analysis);
    } catch (error) {
      console.error("Insight analysis error:", error);
      const message = error instanceof Error ? error.message : "Error al analizar métricas";
      res.status(500).json({ error: message });
    }
  });

  // Image generation
  app.post("/api/ai/generate-image", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    console.log("[AI Image] Request received:", JSON.stringify(req.body));
    try {
      if (!process.env.OPENAI_API_KEY) {
        console.log("[AI Image] ERROR: OPENAI_API_KEY not configured");
        return res.status(503).json({
          error: "El servicio de generación de imágenes no está configurado."
        });
      }

      const userId = req.user?.claims?.sub;
      console.log("[AI Image] User ID:", userId);
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const parseResult = generateImageSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          error: "Datos inválidos", 
          details: parseResult.error.errors.map(e => ({ field: e.path.join("."), message: e.message }))
        });
      }

      const activeProfileContext = await getActiveProfileContext(userId);
      const context = activeProfileContext?.context;
      const activePageName = activeProfileContext?.pageName;
      const {
        businessType,
        businessDescription,
        postContent,
        style,
        size,
        objective,
        targetAudience,
        brandTone,
        colorVibe,
        mood,
        allowTextOverlay,
        includeLogo,
        logoText,
      } = parseResult.data;
      const effectiveBusinessType = context?.businessType?.trim() || businessType;
      const effectiveBusinessDescription =
        context?.businessDescription?.trim() ||
        businessDescription;
      const effectiveObjective =
        (Array.isArray(context?.goals) && context.goals.length > 0 ? context.goals[0] : "") ||
        objective ||
        "";
      const effectiveTargetAudience = context?.targetAudience?.trim() || targetAudience || "";
      const effectiveBrandTone = context?.brandTone?.trim() || brandTone || "";

      console.log("[AI Image] Business type:", effectiveBusinessType, "Description length:", effectiveBusinessDescription?.length);

      console.log("[AI Image] Starting DALL-E generation...");
      const image = await generateAndStoreImage({
        businessType: effectiveBusinessType,
        businessDescription: effectiveBusinessDescription,
        postContent,
        style,
        objective: effectiveObjective,
        targetAudience: effectiveTargetAudience,
        brandTone: effectiveBrandTone,
        pageName: activePageName,
        colorVibe,
        mood,
        allowTextOverlay,
        includeLogo,
        logoText: logoText || activePageName || undefined,
        size,
      }, userId);

      // Persist generated asset in unified media library.
      try {
        const fileName = `ai-generated-${Date.now()}.png`;
        await mediaLibraryService.addMedia({
          userId,
          fileName,
          originalName: fileName,
          fileUrl: image.url,
          thumbnailUrl: image.previewUrl || image.url,
          fileType: "image/png",
          fileSize: 0,
          mimeType: "image/png",
          source: "ai_generated",
          tags: ["ia", "generado", "social"],
        });
      } catch (libraryError) {
        console.error("[AI Image] Generated image but failed to register in media library:", libraryError);
      }

      console.log("[AI Image] Generation successful, URL:", image.url, "Preview:", image.previewUrl);
      
      // Update usage tracking for AI image generation
      if (userId) {
        await updateSubscriptionUsage(userId);
      }
      
      res.json({
        success: true,
        image: {
          url: image.url,
          previewUrl: image.previewUrl,
          revisedPrompt: image.revisedPrompt,
        }
      });
    } catch (error) {
      console.error("[AI Image] Generation error:", error);
      const message = error instanceof Error ? error.message : "Error al generar imagen";
      res.status(500).json({ error: message });
    }
  });
}
