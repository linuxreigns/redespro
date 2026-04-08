import type { Express, Request, Response } from "express";
import { isAuthenticated, verifyCsrfToken } from "../middleware/auth";
import { optimizerAgent } from "../agents/optimizer/OptimizerAgent";
import { strategyMemory } from "../memory/index.js";
import { db } from "../db";
import { optimizations } from "../../shared/models/optimizations";
import { eq } from "drizzle-orm";

/**
 * Rutas API para Optimizer Agent
 * 
 * Endpoints para optimización de estrategia basada en resultados
 */

export function registerOptimizerRoutes(app: Express) {
  /**
   * POST /api/agents/optimizer/analyze
   * Genera optimización basada en aprendizajes
   */
  app.post("/api/agents/optimizer/analyze", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { days = 30, force = false } = req.body;

      // Generar optimización
      const optimization = await optimizerAgent.optimize({
        userId,
        days: Math.min(days, 90), // Máximo 90 días
        force,
      });

      res.json({
        success: true,
        optimization: {
          summary: optimization.summary,
          score: optimization.score,
          recommendations: optimization.recommendations,
          strategyAdjustment: optimization.strategyAdjustment,
          quickWins: optimization.quickWins,
          longTermChanges: optimization.longTermChanges,
          shouldRegenerateStrategy: optimization.shouldRegenerateStrategy,
        },
      });
    } catch (error) {
      console.error("[Optimizer API] Error:", error);
      
      if (error instanceof Error) {
        if (error.message.includes("OPENAI_API_KEY")) {
          return res.status(503).json({
            error: "Servicio de IA no configurado",
            message: "El administrador debe configurar la API key de OpenAI",
          });
        }
      }

      res.status(500).json({
        error: "Error al optimizar",
        message: error instanceof Error ? error.message : "Error interno",
      });
    }
  });

  /**
   * POST /api/agents/optimizer/apply
   * Aplica optimizaciones a la estrategia
   */
  app.post("/api/agents/optimizer/apply", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { optimizationReport } = req.body;

      if (!optimizationReport) {
        return res.status(400).json({
          error: "Datos inválidos",
          message: "Se requiere reporte de optimización",
        });
      }

      // Aplicar optimizaciones
      const result = await optimizerAgent.applyOptimizations(userId, optimizationReport);

      if (result.success) {
        // Track optimization in database
        const changesApplied = (optimizationReport.recommendations || []).map((rec: { type?: string; title?: string; description?: string; impact?: string }) => ({
          type: rec.type || "recommendation",
          description: rec.title || rec.description,
          impact: (rec.impact as "high" | "medium" | "low") || "medium",
          applied: true,
        }));

        await db.insert(optimizations).values({
          userId,
          strategyId: result.newStrategyId || null,
          scoreBefore: optimizationReport.score || null,
          scoreAfter: optimizationReport.score ? Math.min(100, optimizationReport.score + 10) : null,
          changesApplied,
          summary: optimizationReport.summary || null,
          metadata: {
            daysAnalyzed: optimizationReport.daysAnalyzed || 30,
            recommendationsCount: (optimizationReport.recommendations || []).length,
            quickWinsCount: (optimizationReport.quickWins || []).length,
          },
        });

        res.json({
          success: true,
          message: result.message,
          newStrategyId: result.newStrategyId,
        });
      } else {
        res.status(400).json({
          success: false,
          error: result.message,
        });
      }
    } catch (error) {
      console.error("[Optimizer API] Error applying optimizations:", error);
      res.status(500).json({
        error: "Error al aplicar optimizaciones",
        message: error instanceof Error ? error.message : "Error interno",
      });
    }
  });

  /**
   * GET /api/agents/optimizer/status
   * Verifica si hay optimizaciones disponibles
   */
  app.get("/api/agents/optimizer/status", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      // Obtener aprendizajes recientes
      const { learningMemory } = await import("../memory");
      const learnings = await learningMemory.getLearnings(userId, { limit: 50 });

      const strategy = await strategyMemory.getActiveStrategy(userId);

      // Fetch last optimization
      const lastOptimizations = await db.select()
        .from(optimizations)
        .where(eq(optimizations.userId, userId))
        .orderBy((table) => table.appliedAt)
        .limit(1);

      const hasEnoughData = learnings.length >= 3;
      const hasStrategy = !!strategy;
      const canOptimize = hasEnoughData && hasStrategy;

      res.json({
        success: true,
        status: {
          learningsCount: learnings.length,
          hasActiveStrategy: hasStrategy,
          canOptimize,
          lastOptimizationAt: lastOptimizations[0]?.appliedAt || null,
        },
      });
    } catch (error) {
      console.error("[Optimizer API] Error checking status:", error);
      res.status(500).json({
        error: "Error al verificar estado",
        message: error instanceof Error ? error.message : "Error interno",
      });
    }
  });

  /**
   * GET /api/agents/optimizer/history
   * Obtiene historial de optimizaciones
   */
  app.get("/api/agents/optimizer/history", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const history = await db.select()
        .from(optimizations)
        .where(eq(optimizations.userId, userId))
        .orderBy((table) => table.appliedAt)
        .limit(10);

      res.json({
        success: true,
        history,
      });
    } catch (error) {
      console.error("[Optimizer API] Error fetching history:", error);
      res.status(500).json({
        error: "Error al obtener historial",
        message: error instanceof Error ? error.message : "Error interno",
      });
    }
  });

  /**
   * POST /api/agents/optimizer/regenerate-strategy
   * Regenera estrategia con optimizaciones aplicadas
   */
  app.post("/api/agents/optimizer/regenerate-strategy", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { optimizationReport } = req.body;

      if (!optimizationReport || !optimizationReport.strategyAdjustment) {
        return res.status(400).json({
          error: "Datos inválidos",
          message: "Se requiere reporte de optimización con ajustes",
        });
      }

      // Aplicar optimizaciones (que regenera la estrategia)
      const result = await optimizerAgent.applyOptimizations(userId, optimizationReport);

      res.json({
        success: result.success,
        message: result.message,
        newStrategyId: result.newStrategyId,
      });
    } catch (error) {
      console.error("[Optimizer API] Error regenerating strategy:", error);
      res.status(500).json({
        error: "Error al regenerar estrategia",
        message: error instanceof Error ? error.message : "Error interno",
      });
    }
  });
}
