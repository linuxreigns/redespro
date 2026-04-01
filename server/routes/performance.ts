import type { Express, Request, Response } from "express";
import { isAuthenticated, verifyCsrfToken } from "../middleware/auth";
import { performanceAnalystAgent } from "../agents/performance/PerformanceAnalystAgent";
import { getInstagramInsights, getFacebookInsights } from "../meta/insightsService";

/**
 * Rutas API para Performance Analyst Agent
 * 
 * Endpoints para análisis de rendimiento y generación de insights
 */

export function registerPerformanceAnalystRoutes(app: Express) {
  /**
   * POST /api/agents/performance/analyze
   * Analiza el rendimiento y genera insights
   */
  app.post("/api/agents/performance/analyze", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { days = 30 } = req.body;

      // Obtener métricas de Instagram y Facebook
      let instagramMetrics = null;
      let facebookMetrics = null;

      try {
        instagramMetrics = await getInstagramInsights(userId);
      } catch (error) {
        console.error("Error fetching Instagram insights:", error);
      }

      try {
        facebookMetrics = await getFacebookInsights(userId);
      } catch (error) {
        console.error("Error fetching Facebook insights:", error);
      }

      if (!instagramMetrics && !facebookMetrics) {
        return res.status(400).json({
          error: "No data available",
          message: "No hay métricas disponibles. Conecta Instagram o Facebook para analizar rendimiento.",
        });
      }

      // Analizar rendimiento
      const report = await performanceAnalystAgent.analyzePerformance({
        userId,
        instagramMetrics,
        facebookMetrics,
        days: Math.min(days, 90), // Máximo 90 días
      });

      res.json({
        success: true,
        report: {
          summary: report.summary,
          score: report.score,
          insights: report.insights,
          patterns: report.patterns,
          recommendations: report.recommendations,
          topPerformers: report.topPerformers,
          underperformers: report.underperformers,
        },
      });
    } catch (error) {
      console.error("[Performance Analyst API] Error:", error);
      
      if (error instanceof Error) {
        if (error.message.includes("OPENAI_API_KEY")) {
          return res.status(503).json({
            error: "Servicio de IA no configurado",
            message: "El administrador debe configurar la API key de OpenAI",
          });
        }
      }

      res.status(500).json({
        error: "Error al analizar rendimiento",
        message: error instanceof Error ? error.message : "Error interno",
      });
    }
  });

  /**
   * GET /api/agents/performance/insights
   * Obtiene insights guardados (sin generar nuevos)
   */
  app.get("/api/agents/performance/insights", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      // Aquí se podrían obtener insights guardados en la BD
      // Por ahora retornamos placeholder
      res.json({
        success: true,
        insights: [],
        message: "Funcionalidad en desarrollo",
      });
    } catch (error) {
      console.error("[Performance Analyst API] Error fetching insights:", error);
      res.status(500).json({
        error: "Error al obtener insights",
        message: error instanceof Error ? error.message : "Error interno",
      });
    }
  });

  /**
   * POST /api/agents/performance/compare
   * Compara rendimiento entre dos períodos
   */
  app.post("/api/agents/performance/compare", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { currentMetrics, previousMetrics } = req.body;

      if (!currentMetrics || !previousMetrics) {
        return res.status(400).json({
          error: "Datos inválidos",
          message: "Se requieren métricas de ambos períodos",
        });
      }

      const comparison = await performanceAnalystAgent.comparePeriods(
        userId,
        currentMetrics,
        previousMetrics
      );

      res.json({
        success: true,
        comparison,
      });
    } catch (error) {
      console.error("[Performance Analyst API] Error comparing periods:", error);
      res.status(500).json({
        error: "Error al comparar períodos",
        message: error instanceof Error ? error.message : "Error interno",
      });
    }
  });

  /**
   * GET /api/agents/performance/quick-score
   * Obtiene score rápido de rendimiento (sin IA)
   */
  app.get("/api/agents/performance/quick-score", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      let instagramMetrics = null;
      let facebookMetrics = null;

      try {
        instagramMetrics = await getInstagramInsights(userId);
      } catch (error) {
        // Ignorar error
      }

      try {
        facebookMetrics = await getFacebookInsights(userId);
      } catch (error) {
        // Ignorar error
      }

      if (!instagramMetrics && !facebookMetrics) {
        return res.status(400).json({
          error: "No data",
          message: "No hay métricas disponibles",
        });
      }

      // Calcular score simple
      const engagementRate = instagramMetrics?.engagementRate || 0;
      const growthRate = instagramMetrics?.followersGrowth || facebookMetrics?.pageFollowersGrowth || 0;

      let score = 50;
      if (engagementRate > 3) score += 30;
      else if (engagementRate > 1) score += 20;
      else if (engagementRate > 0.5) score += 10;

      if (growthRate > 2) score += 20;
      else if (growthRate > 0) score += 10;

      const scoreLabel = score >= 80 ? "Excelente" : score >= 60 ? "Bueno" : score >= 40 ? "Regular" : "Necesita mejora";

      res.json({
        success: true,
        score,
        scoreLabel,
        engagementRate,
        growthRate,
      });
    } catch (error) {
      console.error("[Performance Analyst API] Error calculating quick score:", error);
      res.status(500).json({
        error: "Error al calcular score",
        message: error instanceof Error ? error.message : "Error interno",
      });
    }
  });
}
