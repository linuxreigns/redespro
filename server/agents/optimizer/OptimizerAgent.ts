import OpenAI from "openai";
import { learningMemory, strategyMemory, businessMemory } from "../../memory/index.js";
import type { ContentStrategy } from "../../../shared/schema";

/**
 * Agent Optimizer — Agente responsable de optimizar estrategia basado en resultados
 * 
 * Este agente analiza aprendizajes previos, detecta qué funcionó y qué no,
 * y genera recomendaciones de optimización para la estrategia futura.
 */

interface OptimizationInput {
  userId: string;
  days?: number; // días a analizar (default: 30)
  force?: boolean; // forzar optimización aunque no haya suficientes datos
}

interface OptimizationRecommendation {
  id: string;
  category: "strategy" | "timing" | "content" | "frequency" | "hashtags" | "visual";
  priority: "high" | "medium" | "low";
  title: string;
  description: string;
  currentApproach: string;
  recommendedChange: string;
  expectedImpact: string;
  confidence: number; // 0-100, qué tan seguro está el agente
  dataSupport?: Record<string, any>;
}

interface StrategyAdjustment {
  pillarAdjustments: Array<{
    pillarId: string;
    pillarName: string;
    currentPercentage: number;
    recommendedPercentage: number;
    reason: string;
  }>;
  frequencyAdjustment?: {
    current: number;
    recommended: number;
    reason: string;
  };
  timingAdjustment?: {
    currentDays: string[];
    currentHours: number[];
    recommendedDays: string[];
    recommendedHours: number[];
    reason: string;
  };
  contentTypesAdjustment?: {
    keep: string[];
    increase: string[];
    decrease: string[];
    reason: string;
  };
}

interface OptimizationReport {
  summary: string;
  score: number; // 0-100, qué tanto se puede optimizar
  recommendations: OptimizationRecommendation[];
  strategyAdjustment?: StrategyAdjustment;
  quickWins: OptimizationRecommendation[];
  longTermChanges: OptimizationRecommendation[];
  shouldRegenerateStrategy: boolean;
}

function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY no está configurada");
  }
  return new OpenAI({ apiKey });
}

export class OptimizerAgent {
  private openai: OpenAI;

  constructor() {
    this.openai = getOpenAIClient();
  }

  /**
   * Genera optimización basada en aprendizajes
   */
  async optimize(input: OptimizationInput): Promise<OptimizationReport> {
    const { userId, days = 30, force = false } = input;

    // Obtener aprendizajes
    const learnings = await learningMemory.getLearnings(userId, { limit: 50 });
    
    // Obtener estrategia actual
    const strategy = await strategyMemory.getActiveStrategy(userId);
    
    // Obtener perfil del negocio
    const profile = await businessMemory.getProfile(userId);

    // Verificar si hay suficientes datos
    if (learnings.length < 3 && !force) {
      return {
        summary: "No hay suficientes datos para optimizar. Publica más contenido para obtener aprendizajes.",
        score: 0,
        recommendations: [],
        quickWins: [],
        longTermChanges: [],
        shouldRegenerateStrategy: false,
      };
    }

    // Analizar aprendizajes con IA
    const analysis = await this.analyzeLearningsWithAI({
      learnings,
      strategy,
      profile,
      days,
    });

    // Generar recomendaciones
    const recommendations = await this.generateRecommendations(analysis, strategy);

    // Generar ajustes de estrategia
    const strategyAdjustment = strategy
      ? await this.generateStrategyAdjustments(analysis, strategy)
      : undefined;

    // Separar quick wins de cambios a largo plazo
    const quickWins = recommendations.filter((r) => r.priority === "high" && r.confidence >= 70);
    const longTermChanges = recommendations.filter((r) => r.priority !== "high" || r.confidence < 70);

    // Calcular score de optimización
    const score = this.calculateOptimizationScore(recommendations, learnings);

    // Determinar si se debe regenerar la estrategia
    const shouldRegenerateStrategy =
      strategyAdjustment?.pillarAdjustments.some((p) => Math.abs(p.recommendedPercentage - p.currentPercentage) > 15) ||
      recommendations.filter((r) => r.priority === "high").length >= 3;

    // Generar resumen
    const summary = this.generateSummary(score, recommendations, shouldRegenerateStrategy);

    return {
      summary,
      score,
      recommendations,
      strategyAdjustment,
      quickWins,
      longTermChanges,
      shouldRegenerateStrategy,
    };
  }

  /**
   * Analiza aprendizajes con IA
   */
  private async analyzeLearningsWithAI(params: {
    learnings: any[];
    strategy: ContentStrategy | null;
    profile: any;
    days: number;
  }): Promise<{
    topPerformers: any[];
    underperformers: any[];
    patterns: Record<string, any>;
    insights: string[];
  }> {
    const { learnings, strategy, profile, days } = params;

    // Agrupar por tipo de contenido, pilar, horario, etc.
    const byContentType: Record<string, { count: number; avgScore: number }> = {};
    const byPillar: Record<string, { count: number; avgScore: number }> = {};
    const byPlatform: Record<string, { count: number; avgScore: number }> = {};
    const byHour: Record<number, { count: number; avgScore: number }> = {};

    learnings.forEach((learning) => {
      const score = learning.performanceScore || 50;

      // Por tipo de contenido
      if (learning.contentType) {
        if (!byContentType[learning.contentType]) {
          byContentType[learning.contentType] = { count: 0, avgScore: 0 };
        }
        byContentType[learning.contentType].count++;
        byContentType[learning.contentType].avgScore += score;
      }

      // Por pilar
      if (learning.pillar) {
        if (!byPillar[learning.pillar]) {
          byPillar[learning.pillar] = { count: 0, avgScore: 0 };
        }
        byPillar[learning.pillar].count++;
        byPillar[learning.pillar].avgScore += score;
      }

      // Por plataforma
      if (learning.platform) {
        if (!byPlatform[learning.platform]) {
          byPlatform[learning.platform] = { count: 0, avgScore: 0 };
        }
        byPlatform[learning.platform].count++;
        byPlatform[learning.platform].avgScore += score;
      }
    });

    // Calcular promedios
    Object.keys(byContentType).forEach((key) => {
      byContentType[key].avgScore /= byContentType[key].count;
    });
    Object.keys(byPillar).forEach((key) => {
      byPillar[key].avgScore /= byPillar[key].count;
    });
    Object.keys(byPlatform).forEach((key) => {
      byPlatform[key].avgScore /= byPlatform[key].count;
    });

    // Identificar mejores y peores
    const topPerformers = learnings
      .filter((l) => l.performanceScore >= 70)
      .sort((a, b) => b.performanceScore - a.performanceScore)
      .slice(0, 5);

    const underperformers = learnings
      .filter((l) => l.performanceScore < 50)
      .sort((a, b) => a.performanceScore - b.performanceScore)
      .slice(0, 5);

    // Detectar patrones
    const patterns = {
      bestContentType: Object.entries(byContentType).sort((a, b) => b[1].avgScore - a[1].avgScore)[0]?.[0],
      bestPillar: Object.entries(byPillar).sort((a, b) => b[1].avgScore - a[1].avgScore)[0]?.[0],
      bestPlatform: Object.entries(byPlatform).sort((a, b) => b[1].avgScore - a[1].avgScore)[0]?.[0],
      byContentType,
      byPillar,
      byPlatform,
    };

    // Generar insights con IA
    const insights = await this.generateInsightsFromPatterns(patterns, strategy);

    return {
      topPerformers,
      underperformers,
      patterns,
      insights,
    };
  }

  /**
   * Genera insights desde patrones
   */
  private async generateInsightsFromPatterns(
    patterns: any,
    strategy: ContentStrategy | null
  ): Promise<string[]> {
    const prompt = `Analiza estos patrones de rendimiento y genera 3-5 insights accionables:

**PATRONES DETECTADOS:**
- Mejor tipo de contenido: ${patterns.bestContentType || "N/A"}
- Mejor pilar: ${patterns.bestPillar || "N/A"}
- Mejor plataforma: ${patterns.bestPlatform || "N/A"}

**RENDIMIENTO POR TIPO:**
${Object.entries(patterns.byContentType || {})
  .map(([type, data]: [string, any]) => `- ${type}: ${data.count} posts, ${data.avgScore.toFixed(0)} score promedio`)
  .join("\n")}

**RENDIMIENTO POR PILAR:**
${Object.entries(patterns.byPillar || {})
  .map(([pillar, data]: [string, any]) => `- ${pillar}: ${data.count} posts, ${data.avgScore.toFixed(0)} score promedio`)
  .join("\n")}

Genera insights específicos sobre qué ajustar en la estrategia.`;

    try {
      const response = await this.openai.chat.completions.create({
        model: "gpt-4o-mini",
        max_tokens: 1000,
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.7,
      });

      const content = response.choices[0]?.message?.content || "";
      return content.split("\n").filter((line) => line.trim().length > 0);
    } catch (error) {
      console.error("Error generating insights:", error);
      return [];
    }
  }

  /**
   * Genera recomendaciones de optimización
   */
  private async generateRecommendations(
    analysis: any,
    strategy: ContentStrategy | null
  ): Promise<OptimizationRecommendation[]> {
    const recommendations: OptimizationRecommendation[] = [];

    // Recomendación por tipo de contenido
    if (analysis.patterns.bestContentType && analysis.patterns.byContentType) {
      const contentTypeData = analysis.patterns.byContentType as Record<string, { count: number; avgScore: number }>;
      const worstContentType = Object.entries(contentTypeData).sort(
        (a, b) => b[1].avgScore - a[1].avgScore
      )[0];

      if (worstContentType && worstContentType[1].avgScore < 50) {
        recommendations.push({
          id: `opt_content_${Date.now()}`,
          category: "content",
          priority: "high",
          title: `Reducir ${worstContentType[0]}`,
          description: `Este tipo de contenido tiene un score promedio de ${worstContentType[1].avgScore.toFixed(0)}`,
          currentApproach: `Incluye ${worstContentType[0]} en tu estrategia`,
          recommendedChange: `Reduce la frecuencia de ${worstContentType[0]} y enfócate en ${analysis.patterns.bestContentType as string}`,
          expectedImpact: "Mejorar engagement promedio en 15-25%",
          confidence: 75,
          dataSupport: worstContentType[1] as Record<string, any>,
        });
      }
    }

    // Recomendación por pilar
    if (analysis.patterns.bestPillar && analysis.patterns.byPillar) {
      const pillarData = analysis.patterns.byPillar as Record<string, { count: number; avgScore: number }>;
      const worstPillar = Object.entries(pillarData).sort(
        (a, b) => b[1].avgScore - a[1].avgScore
      )[0];

      if (worstPillar && worstPillar[1].avgScore < 50) {
        recommendations.push({
          id: `opt_pillar_${Date.now()}`,
          category: "strategy",
          priority: "medium",
          title: `Revisar pilar "${worstPillar[0]}"`,
          description: `Este pilar tiene un score promedio de ${worstPillar[1].avgScore.toFixed(0)}`,
          currentApproach: `El pilar representa cierto porcentaje de tu contenido`,
          recommendedChange: "Considera ajustar el enfoque o reducir el porcentaje de este pilar",
          expectedImpact: "Mejor alineación con audiencia",
          confidence: 65,
          dataSupport: worstPillar[1] as Record<string, any>,
        });
      }
    }

    // Recomendación de frecuencia
    const avgScore =
      analysis.topPerformers.length > 0
        ? analysis.topPerformers.reduce((sum: number, p: any) => sum + p.performanceScore, 0) /
          analysis.topPerformers.length
        : 50;

    if (avgScore > 70 && strategy && strategy.postingFrequency && strategy.postingFrequency < 5) {
      recommendations.push({
        id: `opt_freq_${Date.now()}`,
        category: "frequency",
        priority: "medium",
        title: "Aumentar frecuencia de publicación",
        description: `Tu contenido de alto rendimiento (score: ${avgScore.toFixed(0)}) merece más visibilidad`,
        currentApproach: `${strategy.postingFrequency} posts/semana`,
        recommendedChange: `Aumenta a ${Math.min(strategy.postingFrequency + 2, 7)} posts/semana`,
        expectedImpact: "Mayor alcance y engagement acumulado",
        confidence: 70,
      });
    }

    // Recomendación de horarios (si hay datos)
    if (strategy?.bestPostingTimes) {
      // Aquí se podría analizar si los horarios actuales son óptimos
      // Por ahora, recomendación genérica
      if (analysis.topPerformers.length >= 3) {
        recommendations.push({
          id: `opt_timing_${Date.now()}`,
          category: "timing",
          priority: "low",
          title: "Validar horarios óptimos",
          description: "Analiza si tus mejores posts coinciden con los horarios sugeridos",
          currentApproach: `${strategy.bestPostingTimes.days?.join(", ") || ""} a las ${strategy.bestPostingTimes.hours?.join(", ") || ""} hrs`,
          recommendedChange: "Experimenta con horarios adyacentes para encontrar óptimos",
          expectedImpact: "Posible mejora de 5-10% en engagement",
          confidence: 50,
        });
      }
    }

    // Recomendación de hashtags
    if (strategy?.hashtagStrategy && analysis.underperformers.length > 0) {
      recommendations.push({
        id: `opt_hashtags_${Date.now()}`,
        category: "hashtags",
        priority: "low",
        title: "Optimizar estrategia de hashtags",
        description: "Algunos posts con bajo rendimiento pueden beneficiarse de mejores hashtags",
        currentApproach: `${strategy.hashtagStrategy.maxPerPost} hashtags por post`,
        recommendedChange: "Prueba con hashtags más específicos y menos competitivos",
        expectedImpact: "Mejor descubrimiento de contenido",
        confidence: 55,
      });
    }

    return recommendations;
  }

  /**
   * Genera ajustes de estrategia
   */
  private async generateStrategyAdjustments(
    analysis: any,
    strategy: ContentStrategy
  ): Promise<StrategyAdjustment | undefined> {
    const pillarAdjustments: StrategyAdjustment["pillarAdjustments"] = [];

    // Ajustar porcentajes de pilares basado en rendimiento
    strategy.pillars.forEach((pillar) => {
      const pillarData = analysis.patterns.byPillar?.[pillar.name];
      if (pillarData) {
        const performanceRatio = pillarData.avgScore / 50; // 1.0 = promedio
        const recommendedPercentage = Math.round(pillar.targetPercentage * performanceRatio);

        // Ajustar para que sume 100% después
        pillarAdjustments.push({
          pillarId: pillar.id,
          pillarName: pillar.name,
          currentPercentage: pillar.targetPercentage,
          recommendedPercentage: Math.max(10, Math.min(50, recommendedPercentage)), // Entre 10% y 50%
          reason: `Score promedio: ${pillarData.avgScore.toFixed(0)}`,
        });
      }
    });

    // Normalizar porcentajes para que sumen 100%
    const total = pillarAdjustments.reduce((sum, p) => sum + p.recommendedPercentage, 0);
    if (total !== 100 && pillarAdjustments.length > 0) {
      const factor = 100 / total;
      pillarAdjustments.forEach((p) => {
        p.recommendedPercentage = Math.round(p.recommendedPercentage * factor);
      });
    }

    // Ajuste de frecuencia
    const avgTopScore =
      analysis.topPerformers.length > 0
        ? analysis.topPerformers.reduce((sum: number, p: any) => sum + p.performanceScore, 0) /
          analysis.topPerformers.length
        : 50;

    const frequencyAdjustment =
      avgTopScore > 70 && strategy.postingFrequency && strategy.postingFrequency < 5
        ? {
            current: strategy.postingFrequency,
            recommended: Math.min(strategy.postingFrequency + 2, 7),
            reason: "Alto rendimiento justifica mayor frecuencia",
          }
        : undefined;

    return {
      pillarAdjustments,
      frequencyAdjustment,
    };
  }

  /**
   * Calcula score de optimización
   */
  private calculateOptimizationScore(
    recommendations: OptimizationRecommendation[],
    learnings: any[]
  ): number {
    let score = 50; // Base

    // Más aprendizajes = más potencial de optimización
    if (learnings.length >= 20) score += 20;
    else if (learnings.length >= 10) score += 10;
    else if (learnings.length >= 5) score += 5;

    // Recomendaciones de alta prioridad = más acción necesaria
    const highPriorityCount = recommendations.filter((r) => r.priority === "high").length;
    if (highPriorityCount >= 3) score += 30;
    else if (highPriorityCount >= 1) score += 15;

    // Confianza promedio
    const avgConfidence =
      recommendations.length > 0
        ? recommendations.reduce((sum, r) => sum + r.confidence, 0) / recommendations.length
        : 0;
    score += (avgConfidence / 100) * 20;

    return Math.min(100, Math.max(0, Math.round(score)));
  }

  /**
   * Genera resumen
   */
  private generateSummary(
    score: number,
    recommendations: OptimizationRecommendation[],
    shouldRegenerateStrategy: boolean
  ): string {
    const scoreLabel = score >= 70 ? "alto" : score >= 40 ? "moderado" : "bajo";
    const actionNeeded = shouldRegenerateStrategy
      ? "Se recomienda regenerar la estrategia."
      : `Hay ${recommendations.length} recomendaciones de optimización.`;

    return `Potencial de optimización ${scoreLabel}. ${actionNeeded}`;
  }

  /**
   * Aplica optimizaciones a la estrategia
   */
  async applyOptimizations(
    userId: string,
    optimizationReport: OptimizationReport
  ): Promise<{ success: boolean; newStrategyId?: string; message: string }> {
    if (!optimizationReport.strategyAdjustment) {
      return {
        success: false,
        message: "No hay ajustes de estrategia para aplicar",
      };
    }

    const strategy = await strategyMemory.getActiveStrategy(userId);
    if (!strategy) {
      return {
        success: false,
        message: "No hay estrategia activa",
      };
    }

    // Actualizar pilares
    const updatedPillars = strategy.pillars.map((pillar) => {
      const adjustment = optimizationReport.strategyAdjustment?.pillarAdjustments.find(
        (p) => p.pillarId === pillar.id
      );
      if (adjustment) {
        return {
          ...pillar,
          targetPercentage: adjustment.recommendedPercentage,
        };
      }
      return pillar;
    });

    // Actualizar frecuencia
    const updatedFrequency = optimizationReport.strategyAdjustment.frequencyAdjustment
      ? optimizationReport.strategyAdjustment.frequencyAdjustment.recommended
      : strategy.postingFrequency;

    // Crear nueva versión de estrategia
    try {
      const newStrategy = await strategyMemory.createNewVersion(strategy.id, userId, {
        pillars: updatedPillars,
        postingFrequency: updatedFrequency ?? undefined,
        notes: `Optimizada el ${new Date().toLocaleDateString()} basada en ${optimizationReport.recommendations.length} recomendaciones`,
      });

      return {
        success: true,
        newStrategyId: newStrategy.id,
        message: "Estrategia optimizada exitosamente",
      };
    } catch (error) {
      console.error("Error applying optimizations:", error);
      return {
        success: false,
        message: "Error al aplicar optimizaciones",
      };
    }
  }
}

// Export types for external use
export type {
  OptimizationInput,
  OptimizationRecommendation,
  StrategyAdjustment,
  OptimizationReport,
};

// Singleton instance
export const optimizerAgent = new OptimizerAgent();
