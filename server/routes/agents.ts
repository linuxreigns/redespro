import type { Express, Request, Response } from "express";
import { isAuthenticated, verifyCsrfToken } from "../middleware/auth";
import { strategistAgent } from "../agents/strategist/StrategistAgent";
import { businessMemory, strategyMemory } from "../memory/index.js";

/**
 * Rutas API para Agent Strategist
 * 
 * Endpoints para generar y gestionar estrategias de contenido
 */

export function registerStrategistRoutes(app: Express) {
  /**
   * POST /api/agents/strategist/generate
   * Genera una nueva estrategia de contenido
   */
  app.post("/api/agents/strategist/generate", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const {
        businessName,
        businessType,
        businessDescription,
        city,
        country,
        targetAudience,
        brandTone,
        goals,
      } = req.body;

      // Validaciones básicas
      if (!businessName || !businessType || !businessDescription || !city) {
        return res.status(400).json({
          error: "Datos incompletos",
          details: [
            { field: "businessName", message: "Requerido" },
            { field: "businessType", message: "Requerido" },
            { field: "businessDescription", message: "Requerido" },
            { field: "city", message: "Requerido" },
          ],
        });
      }

      // Verificar si ya tiene una estrategia activa
      const existingStrategy = await strategyMemory.getActiveStrategy(userId);
      if (existingStrategy) {
        return res.status(409).json({
          error: "Ya tienes una estrategia activa",
          strategyId: existingStrategy.id,
          message: "Debes archivar la estrategia actual antes de generar una nueva",
        });
      }

      // Generar estrategia
      const strategy = await strategistAgent.generateStrategy({
        userId,
        businessName,
        businessType,
        businessDescription,
        city,
        country,
        targetAudience,
        brandTone,
        goals,
      });

      res.status(201).json({
        success: true,
        strategy: {
          strategyId: strategy.strategyId,
          pillars: strategy.pillars,
          postingFrequency: strategy.postingFrequency,
          bestPostingTimes: strategy.bestPostingTimes,
          toneGuidelines: strategy.toneGuidelines,
          visualGuidelines: strategy.visualGuidelines,
          hashtagStrategy: strategy.hashtagStrategy,
          summary: strategy.summary,
        },
      });
    } catch (error) {
      console.error("[Strategist API] Error generating strategy:", error);
      
      if (error instanceof Error) {
        if (error.message.includes("OPENAI_API_KEY")) {
          return res.status(503).json({
            error: "Servicio de IA no configurado",
            message: "El administrador debe configurar la API key de OpenAI",
          });
        }
      }

      res.status(500).json({
        error: "Error al generar estrategia",
        message: error instanceof Error ? error.message : "Error interno",
      });
    }
  });

  /**
   * GET /api/agents/strategy/current
   * Obtiene la estrategia activa actual
   */
  app.get("/api/agents/strategy/current", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const strategy = await strategyMemory.getActiveStrategy(userId);

      if (!strategy) {
        return res.status(404).json({
          error: "No strategy found",
          message: "No tienes una estrategia activa. Genera una nueva estrategia.",
        });
      }

      // Verificar si expiró
      if (strategy.expiresAt && strategy.expiresAt < new Date()) {
        return res.status(410).json({
          error: "Strategy expired",
          message: "Tu estrategia ha expirado. Genera una nueva versión.",
          expiredAt: strategy.expiresAt,
        });
      }

      res.json({
        strategy: {
          id: strategy.id,
          pillars: strategy.pillars,
          postingFrequency: strategy.postingFrequency,
          bestPostingTimes: strategy.bestPostingTimes,
          toneGuidelines: strategy.toneGuidelines,
          visualGuidelines: strategy.visualGuidelines,
          hashtagStrategy: strategy.hashtagStrategy,
          status: strategy.status,
          version: strategy.version,
          generatedAt: strategy.generatedAt,
          expiresAt: strategy.expiresAt,
        },
      });
    } catch (error) {
      console.error("[Strategist API] Error fetching strategy:", error);
      res.status(500).json({ error: "Error al obtener estrategia" });
    }
  });

  /**
   * GET /api/agents/strategy/history
   * Obtiene el historial de estrategias
   */
  app.get("/api/agents/strategy/history", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const strategies = await strategyMemory.getAllStrategies(userId);

      res.json({
        strategies: strategies.map((s) => ({
          id: s.id,
          version: s.version,
          status: s.status,
          generatedAt: s.generatedAt,
          expiresAt: s.expiresAt,
          previousVersionId: s.previousVersionId,
          pillarCount: s.pillars?.length || 0,
        })),
      });
    } catch (error) {
      console.error("[Strategist API] Error fetching history:", error);
      res.status(500).json({ error: "Error al obtener historial" });
    }
  });

  /**
   * POST /api/agents/strategy/:id/activate
   * Activa una estrategia específica
   */
  app.post("/api/agents/strategy/:id/activate", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { id } = req.params;
      const strategy = await strategyMemory.activateStrategy(id, userId);

      if (!strategy) {
        return res.status(404).json({ error: "Estrategia no encontrada" });
      }

      res.json({
        success: true,
        strategy: {
          id: strategy.id,
          status: strategy.status,
          version: strategy.version,
        },
      });
    } catch (error) {
      console.error("[Strategist API] Error activating strategy:", error);
      res.status(500).json({ error: "Error al activar estrategia" });
    }
  });

  /**
   * POST /api/agents/strategy/:id/regenerate
   * Regenera una estrategia con actualizaciones
   */
  app.post("/api/agents/strategy/:id/regenerate", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { id } = req.params;
      const {
        businessName,
        businessType,
        businessDescription,
        city,
        country,
        targetAudience,
        brandTone,
        goals,
      } = req.body;

      const strategy = await strategistAgent.regenerateStrategy(userId, id, {
        businessName,
        businessType,
        businessDescription,
        city,
        country,
        targetAudience,
        brandTone,
        goals,
      });

      res.json({
        success: true,
        strategy: {
          strategyId: strategy.strategyId,
          pillars: strategy.pillars,
          postingFrequency: strategy.postingFrequency,
          bestPostingTimes: strategy.bestPostingTimes,
          summary: strategy.summary,
        },
      });
    } catch (error) {
      console.error("[Strategist API] Error regenerating strategy:", error);
      res.status(500).json({ error: "Error al regenerar estrategia" });
    }
  });

  /**
   * GET /api/business/profile
   * Obtiene el perfil del negocio
   */
  app.get("/api/business/profile", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const profile = await businessMemory.getProfile(userId);

      if (!profile) {
        return res.status(404).json({
          error: "Profile not found",
          message: "No hay un perfil de negocio registrado",
        });
      }

      res.json({
        profile: {
          id: profile.id,
          businessName: profile.businessName,
          businessType: profile.businessType,
          businessDescription: profile.businessDescription,
          city: profile.city,
          country: profile.country,
          targetAudience: profile.targetAudience,
          brandTone: profile.brandTone,
          contentPillars: profile.contentPillars,
          visualStyle: profile.visualStyle,
          goals: profile.goals,
          excludedWords: profile.excludedWords,
          ctaPreference: profile.ctaPreference,
          whatsappNumber: profile.whatsappNumber,
          createdAt: profile.createdAt,
          updatedAt: profile.updatedAt,
        },
      });
    } catch (error) {
      console.error("[Business API] Error fetching profile:", error);
      res.status(500).json({ error: "Error al obtener perfil" });
    }
  });

  /**
   * PUT /api/business/profile
   * Actualiza el perfil del negocio
   */
  app.put("/api/business/profile", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const updates = req.body;

      const profile = await businessMemory.updateProfile(userId, updates);

      if (!profile) {
        return res.status(404).json({
          error: "Profile not found",
          message: "No hay un perfil de negocio registrado",
        });
      }

      res.json({
        success: true,
        profile: {
          id: profile.id,
          businessName: profile.businessName,
          businessType: profile.businessType,
          businessDescription: profile.businessDescription,
          city: profile.city,
          country: profile.country,
          targetAudience: profile.targetAudience,
          brandTone: profile.brandTone,
          contentPillars: profile.contentPillars,
          visualStyle: profile.visualStyle,
          goals: profile.goals,
          excludedWords: profile.excludedWords,
          updatedAt: profile.updatedAt,
        },
      });
    } catch (error) {
      console.error("[Business API] Error updating profile:", error);
      res.status(500).json({ error: "Error al actualizar perfil" });
    }
  });
}
