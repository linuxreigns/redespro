import type { Express, Request, Response } from "express";
import { isAuthenticated, verifyCsrfToken } from "../middleware/auth";
import { generateContent } from "../ai/contentGenerator";
import { analyzeInsights } from "../ai/insightAnalyzer";
import { generateAndStoreImage } from "../ai/imageGenerator";
import { generateContentSchema, analyzeInsightsSchema, generateImageSchema } from "../../shared/api-schemas";

export function registerAIRoutes(app: Express) {
  // Content generation
  app.post("/api/ai/generate-content", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const parseResult = generateContentSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          error: "Datos inválidos", 
          details: parseResult.error.errors.map(e => ({ field: e.path.join("."), message: e.message }))
        });
      }

      const content = await generateContent(parseResult.data);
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

      const analysis = await analyzeInsights({
        businessType: parseResult.data.businessType,
        businessDescription: parseResult.data.businessDescription,
        city: parseResult.data.city,
        goals: parseResult.data.goals ? [parseResult.data.goals] : undefined,
        instagram: parseResult.data.instagram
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
        facebook: parseResult.data.facebook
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

      const { businessType, businessDescription, postContent, style, size } = parseResult.data;
      console.log("[AI Image] Business type:", businessType, "Description length:", businessDescription?.length);

      console.log("[AI Image] Starting DALL-E generation...");
      const image = await generateAndStoreImage({
        businessType,
        businessDescription,
        postContent,
        style,
        size,
      }, userId);

      console.log("[AI Image] Generation successful, URL:", image.url, "Preview:", image.previewUrl);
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
