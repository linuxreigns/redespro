import type { Express, Request, Response } from "express";
import { isAuthenticated, verifyCsrfToken } from "../middleware/auth";
import { contentPlannerAgent } from "../agents/content-planner/ContentPlannerAgent";
import { strategyMemory } from "../memory/index.js";

/**
 * Rutas API para Content Planner Agent
 * 
 * Endpoints para generar ideas de contenido basadas en estrategia
 */

export function registerContentPlannerRoutes(app: Express) {
  /**
   * POST /api/agents/content-planner/generate
   * Genera ideas de contenido para una semana
   */
  app.post("/api/agents/content-planner/generate", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const {
        count = 10,
        pillarId,
        contentType,
        weekStart,
      } = req.body;

      // Verificar que hay estrategia activa
      const strategy = await strategyMemory.getActiveStrategy(userId);
      if (!strategy) {
        return res.status(400).json({
          error: "No strategy found",
          message: "Necesitas una estrategia activa para generar contenido",
        });
      }

      // Generar plan de contenido
      const plan = await contentPlannerAgent.generateContentPlan({
        userId,
        count: Math.min(count, 20), // Máximo 20 ideas por vez
        pillarId,
        contentType,
        weekStart,
      });

      res.json({
        success: true,
        plan: {
          ideas: plan.ideas,
          strategyId: plan.strategyId,
          generatedAt: plan.generatedAt,
          weekStart: plan.weekStart,
          weekEnd: plan.weekEnd,
          count: plan.ideas.length,
        },
      });
    } catch (error) {
      console.error("[Content Planner API] Error:", error);
      
      if (error instanceof Error) {
        if (error.message.includes("OPENAI_API_KEY")) {
          return res.status(503).json({
            error: "Servicio de IA no configurado",
            message: "El administrador debe configurar la API key de OpenAI",
          });
        }
        if (error.message.includes("estrategia")) {
          return res.status(400).json({
            error: "Estrategia requerida",
            message: error.message,
          });
        }
      }

      res.status(500).json({
        error: "Error al generar contenido",
        message: error instanceof Error ? error.message : "Error interno",
      });
    }
  });

  /**
   * POST /api/agents/content-planner/fill-empty-days
   * Genera ideas para días vacíos en el calendario
   */
  app.post("/api/agents/content-planner/fill-empty-days", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { emptyDays } = req.body as { emptyDays: Array<{ date: string; dayOfWeek: string }> };

      if (!emptyDays || emptyDays.length === 0) {
        return res.status(400).json({
          error: "Datos inválidos",
          message: "No se proporcionaron días vacíos",
        });
      }

      // Generar ideas para días vacíos
      const ideas = await contentPlannerAgent.generateIdeasForEmptyDays(userId, emptyDays);

      res.json({
        success: true,
        ideas,
        count: ideas.length,
      });
    } catch (error) {
      console.error("[Content Planner API] Error filling empty days:", error);
      res.status(500).json({
        error: "Error al generar contenido",
        message: error instanceof Error ? error.message : "Error interno",
      });
    }
  });

  /**
   * POST /api/agents/content-planner/idea-to-post
   * Convierte una idea en un post listo para crear
   */
  app.post("/api/agents/content-planner/idea-to-post", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { idea, scheduledDate } = req.body;

      if (!idea || !scheduledDate) {
        return res.status(400).json({
          error: "Datos inválidos",
          message: "Se requiere idea y fecha programada",
        });
      }

      const postData = await contentPlannerAgent.ideaToPost(idea, scheduledDate);

      res.json({
        success: true,
        post: postData,
      });
    } catch (error) {
      console.error("[Content Planner API] Error converting idea to post:", error);
      res.status(500).json({
        error: "Error al convertir idea",
        message: error instanceof Error ? error.message : "Error interno",
      });
    }
  });

  /**
   * GET /api/agents/content-planner/suggestions
   * Obtiene sugerencias de contenido rápido (sin IA, basado en estrategia)
   */
  app.get("/api/agents/content-planner/suggestions", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const strategy = await strategyMemory.getActiveStrategy(userId);
      if (!strategy) {
        return res.status(404).json({
          error: "No strategy found",
          message: "No hay estrategia activa",
        });
      }

      // Generar sugerencias simples basadas en pilares
      const suggestions = strategy.pillars.map((pillar, index) => ({
        id: `suggestion_${index}`,
        pillarId: pillar.id,
        pillarName: pillar.name,
        title: `Idea basada en ${pillar.name}`,
        description: pillar.examples?.[0] || pillar.description,
        contentType: pillar.contentTypes?.[0] || "image" as "image",
        suggestedDay: strategy.bestPostingTimes?.days?.[index % strategy.bestPostingTimes.days.length] || "lunes",
        suggestedHour: strategy.bestPostingTimes?.hours?.[0] || 10,
      }));

      res.json({
        success: true,
        suggestions,
        strategyId: strategy.id,
      });
    } catch (error) {
      console.error("[Content Planner API] Error fetching suggestions:", error);
      res.status(500).json({
        error: "Error al obtener sugerencias",
        message: error instanceof Error ? error.message : "Error interno",
      });
    }
  });
}
