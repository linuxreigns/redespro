import OpenAI from "openai";
import { learningMemory, strategyMemory } from "../../memory/index.js";
import type { InstagramInsights, FacebookInsights } from "../../meta/insightsService";

/**
 * Agent Performance Analyst — Agente responsable de interpretar métricas
 *
 * Este agente analiza los resultados de publicaciones, detecta patrones,
 * y genera insights accionables basados en datos reales.
 */

// Alias types for backward compatibility
type InstagramMetrics = Pick<InstagramInsights,
  | "followers"
  | "reach"
  | "impressions"
  | "websiteClicks"
  | "engagementRate"
  | "totalLikes"
  | "totalComments"
  | "totalShares"
  | "followersGrowth"
> & {
  followersChange?: number | null;
};

type FacebookMetrics = Pick<FacebookInsights,
  | "pageFollowers"
  | "pageImpressions"
  | "websiteClicks"
  | "postEngagements"
  | "netFansGrowth"
>;

interface PostPerformance {
  id: string;
  platform: "instagram" | "facebook";
  contentType: "reel" | "carousel" | "image" | "story";
  pillar?: string;
  publishedAt: string;
  metrics: {
    reach?: number;
    impressions?: number;
    engagement?: number;
    likes?: number;
    comments?: number;
    shares?: number;
    saves?: number;
    follows?: number;
    websiteClicks?: number;
  };
  performanceScore: number; // 0-100
}

interface PerformanceAnalysisInput {
  userId: string;
  instagramMetrics?: InstagramMetrics | null;
  facebookMetrics?: FacebookMetrics | null;
  recentPosts?: PostPerformance[];
  days?: number; // días a analizar (default: 30)
}

interface PerformanceInsight {
  type: "success" | "improvement" | "opportunity" | "warning";
  category: "engagement" | "reach" | "timing" | "content" | "audience" | "growth";
  title: string;
  description: string;
  impact: "high" | "medium" | "low";
  data?: Record<string, any>;
  recommendation: string;
}

interface PerformanceReport {
  summary: string;
  score: number; // 0-100
  insights: PerformanceInsight[];
  topPerformers: PostPerformance[];
  underperformers: PostPerformance[];
  patterns: {
    bestContentType: string;
    bestPostingTime: string;
    bestDayOfWeek: string;
    avgEngagementRate: number;
    growthRate: number;
  };
  recommendations: Array<{
    action: string;
    expectedImpact: string;
    priority: "high" | "medium" | "low";
  }>;
}

function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY no está configurada");
  }
  return new OpenAI({ apiKey });
}

export class PerformanceAnalystAgent {
  private openai: OpenAI;

  constructor() {
    this.openai = getOpenAIClient();
  }

  /**
   * Analiza el rendimiento y genera insights
   */
  async analyzePerformance(input: PerformanceAnalysisInput): Promise<PerformanceReport> {
    const { userId, instagramMetrics, facebookMetrics, recentPosts = [], days = 30 } = input;

    // Calcular métricas agregadas
    const aggregatedMetrics = this.aggregateMetrics(instagramMetrics, facebookMetrics);

    // Analizar posts individuales
    const postAnalysis = await this.analyzePosts(recentPosts, aggregatedMetrics);

    // Generar insights con IA
    const insights = await this.generateInsightsWithAI({
      metrics: aggregatedMetrics,
      posts: recentPosts,
      postAnalysis,
    });

    // Detectar patrones
    const patterns = this.detectPatterns(recentPosts, instagramMetrics, facebookMetrics);

    // Generar recomendaciones
    const recommendations = this.generateRecommendations(insights, patterns);

    // Calcular score general
    const score = this.calculateOverallScore(aggregatedMetrics, patterns, postAnalysis);

    // Obtener top y bottom performers
    const sortedPosts = [...recentPosts].sort((a, b) => b.performanceScore - a.performanceScore);
    const topPerformers = sortedPosts.slice(0, 3);
    const underperformers = sortedPosts.slice(-3).reverse();

    // Generar resumen ejecutivo
    const summary = this.generateSummary(score, insights, patterns);

    // Guardar aprendizajes
    await this.saveLearnings(userId, postAnalysis, insights);

    return {
      summary,
      score,
      insights,
      topPerformers,
      underperformers,
      patterns,
      recommendations,
    };
  }

  /**
   * Agrega métricas de Instagram y Facebook
   */
  private aggregateMetrics(
    instagram: InstagramMetrics | null | undefined,
    facebook: FacebookMetrics | null | undefined
  ): {
    totalReach: number;
    totalImpressions: number;
    totalEngagement: number;
    totalFollowers: number;
    engagementRate: number;
    growthRate: number;
    websiteClicks: number;
    hasInstagram: boolean;
    hasFacebook: boolean;
  } {
    const hasInstagram = !!instagram;
    const hasFacebook = !!facebook;

    const totalReach = (instagram?.reach || 0) + (facebook?.pageImpressions || 0);
    const totalImpressions = (instagram?.impressions || 0) + (facebook?.pageImpressions || 0);
    const totalEngagement =
      (instagram?.totalLikes || 0) +
      (instagram?.totalComments || 0) +
      (instagram?.totalShares || 0) +
      (facebook?.postEngagements || 0);
    const totalFollowers = (instagram?.followers || 0) + (facebook?.pageFollowers || 0);
    const websiteClicks = (instagram?.websiteClicks || 0) + (facebook?.websiteClicks || 0);

    const engagementRate = totalFollowers > 0 ? (totalEngagement / totalFollowers) * 100 : 0;
    const growthRate = instagram?.followersChange || facebook?.netFansGrowth || 0;

    return {
      totalReach,
      totalImpressions,
      totalEngagement,
      totalFollowers,
      engagementRate,
      growthRate,
      websiteClicks,
      hasInstagram,
      hasFacebook,
    };
  }

  /**
   * Analiza posts individuales
   */
  private async analyzePosts(
    posts: PostPerformance[],
    metrics: any
  ): Promise<Array<PostPerformance & { analysis: string }>> {
    if (posts.length === 0) {
      return [];
    }

    const avgEngagement = metrics.totalEngagement / posts.length || 0;

    return posts.map((post) => ({
      ...post,
      analysis: post.performanceScore > 70 ? "Alto rendimiento" : post.performanceScore > 40 ? "Rendimiento promedio" : "Bajo rendimiento",
    }));
  }

  /**
   * Genera insights usando IA
   */
  private async generateInsightsWithAI(params: {
    metrics: any;
    posts: PostPerformance[];
    postAnalysis: any[];
  }): Promise<PerformanceInsight[]> {
    const { metrics, posts, postAnalysis } = params;

    const prompt = this.buildInsightsPrompt(metrics, posts, postAnalysis);

    const response = await this.openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 3000,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `Eres un Performance Analyst Agent experto en redes sociales.
Tu trabajo es convertir métricas en INSIGHTS ACCIONABLES.

Cada insight debe ser:
- Específico (basado en datos reales)
- Accionable (qué hacer exactamente)
- Priorizado (impacto claro)

Genera 5-7 insights priorizados de alta a baja importancia.`,
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      return this.generateFallbackInsights(metrics, posts);
    }

    try {
      const parsed = JSON.parse(content) as RawInsightsResponse;
      const normalizedInsights = (parsed.insights || [])
        .filter((i) => i.title && i.description)
        .map((i): PerformanceInsight | null => {
          if (!isInsightType(i.type) || !isInsightCategory(i.category) || !isImpact(i.impact) || !i.recommendation) {
            return null;
          }

          return {
            type: i.type,
            category: i.category,
            title: i.title,
            description: i.description,
            impact: i.impact,
            recommendation: i.recommendation,
          };
        })
        .filter((insight): insight is PerformanceInsight => insight !== null);

      return normalizedInsights.length > 0
        ? normalizedInsights
        : this.generateFallbackInsights(metrics, posts);
    } catch (error) {
      console.error("Error parsing insights:", error);
      return this.generateFallbackInsights(metrics, posts);
    }
  }

  /**
   * Construye el prompt para insights
   */
  private buildInsightsPrompt(metrics: any, posts: PostPerformance[], postAnalysis: any[]): string {
    return `Analiza el siguiente rendimiento de redes sociales:

**MÉTRICAS GENERALES:**
- Alcance total: ${metrics.totalReach.toLocaleString()}
- Impresiones totales: ${metrics.totalImpressions.toLocaleString()}
- Engagement total: ${metrics.totalEngagement.toLocaleString()}
- Seguidores totales: ${metrics.totalFollowers.toLocaleString()}
- Tasa de engagement: ${metrics.engagementRate.toFixed(2)}%
- Tasa de crecimiento: ${metrics.growthRate}%
- Clics al sitio web: ${metrics.websiteClicks}
- Plataformas: ${metrics.hasInstagram ? "Instagram" : ""}${metrics.hasInstagram && metrics.hasFacebook ? " y " : ""}${metrics.hasFacebook ? "Facebook" : ""}

**POSTS ANALIZADOS:** ${posts.length}
${posts.slice(0, 10).map((p, i) => `
${i + 1}. ${p.platform} - ${p.contentType} (Score: ${p.performanceScore}/100)
   - Reach: ${p.metrics.reach || 0}, Engagement: ${p.metrics.engagement || 0}
`).join("\n")}

**RESPUESTA REQUERIDA (JSON):**
{
  "insights": [
    {
      "type": "success|improvement|opportunity|warning",
      "category": "engagement|reach|timing|content|audience|growth",
      "title": "Título corto y claro",
      "description": "Explicación basada en datos",
      "impact": "high|medium|low",
      "recommendation": "Acción concreta a tomar"
    }
  ]
}

**REGLAS:**
1. Genera exactamente 5-7 insights
2. Al menos 1 debe ser "success" (algo que funciona bien)
3. Al menos 2 deben ser "improvement" o "opportunity"
4. Basa cada insight en datos específicos
5. Sé accionable en las recomendaciones

Genera SOLO el JSON, sin texto adicional.`;
  }

  /**
   * Genera insights fallback (sin IA)
   */
  private generateFallbackInsights(metrics: any, posts: PostPerformance[]): PerformanceInsight[] {
    const insights: PerformanceInsight[] = [];

    // Insight de engagement
    if (metrics.engagementRate < 1) {
      insights.push({
        type: "improvement",
        category: "engagement",
        title: "Engagement bajo detectado",
        description: `Tu tasa de engagement es ${metrics.engagementRate.toFixed(2)}%, por debajo del promedio de la industria (1-3%).`,
        impact: "high",
        recommendation: "Incorpora más llamados a la acción, usa preguntas en tus captions, y responde todos los comentarios.",
      });
    } else if (metrics.engagementRate > 3) {
      insights.push({
        type: "success",
        category: "engagement",
        title: "¡Excelente engagement!",
        description: `Tu tasa de engagement es ${metrics.engagementRate.toFixed(2)}%, por encima del promedio.`,
        impact: "high",
        recommendation: "Continúa con tu estrategia actual. Documenta qué tipo de contenido genera más engagement.",
      });
    }

    // Insight de crecimiento
    if (metrics.growthRate < 0) {
      insights.push({
        type: "warning",
        category: "growth",
        title: "Pérdida de seguidores",
        description: `Estás perdiendo seguidores (${metrics.growthRate}%).`,
        impact: "high",
        recommendation: "Revisa la frecuencia y calidad de tu contenido. Evita contenido excesivamente promocional.",
      });
    }

    // Insight de website clicks
    if (metrics.websiteClicks < 10 && metrics.totalReach > 1000) {
      insights.push({
        type: "opportunity",
        category: "reach",
        title: "Baja conversión a website",
        description: `Solo ${metrics.websiteClicks} clics al sitio web con ${metrics.totalReach.toLocaleString()} de alcance.`,
        impact: "medium",
        recommendation: "Agrega enlaces directos en tus stories, usa el sticker de enlace, y menciona tu link en bio.",
      });
    }

    // Insight de consistencia
    if (posts.length < 10) {
      insights.push({
        type: "improvement",
        category: "content",
        title: "Frecuencia de publicación baja",
        description: `Solo ${posts.length} posts para analizar. La consistencia es clave.`,
        impact: "medium",
        recommendation: "Aumenta a al menos 3-4 posts por semana para mantener engagement constante.",
      });
    }

    return insights;
  }

  /**
   * Detecta patrones en los datos
   */
  private detectPatterns(
    posts: PostPerformance[],
    instagram: InstagramMetrics | null | undefined,
    facebook: FacebookMetrics | null | undefined
  ): PerformanceReport["patterns"] {
    // Analizar por tipo de contenido
    const contentTypes: Record<string, { count: number; totalEngagement: number }> = {};
    posts.forEach((post) => {
      if (!contentTypes[post.contentType]) {
        contentTypes[post.contentType] = { count: 0, totalEngagement: 0 };
      }
      contentTypes[post.contentType].count++;
      contentTypes[post.contentType].totalEngagement += post.metrics.engagement || 0;
    });

    const bestContentType = Object.entries(contentTypes).sort(
      (a, b) => b[1].totalEngagement / b[1].count - a[1].totalEngagement / a[1].count
    )[0]?.[0] || "image";

    // Usar datos de la estrategia para horarios óptimos
    // Las métricas históricas no tienen hourlyEngagement o dayOfWeekEngagement
    const bestHour = 10; // Default valor
    const bestDay = "miércoles"; // Default valor

    return {
      bestContentType,
      bestPostingTime: `${bestHour}:00`,
      bestDayOfWeek: bestDay,
      avgEngagementRate: instagram?.engagementRate || 0,
      growthRate: instagram?.followersChange || facebook?.netFansGrowth || 0,
    };
  }

  /**
   * Genera recomendaciones basadas en insights
   */
  private generateRecommendations(
    insights: PerformanceInsight[],
    patterns: PerformanceReport["patterns"]
  ): PerformanceReport["recommendations"] {
    const recommendations: PerformanceReport["recommendations"] = [];

    // Basado en insights de alto impacto
    const highImpactInsights = insights.filter((i) => i.impact === "high");
    highImpactInsights.forEach((insight) => {
      recommendations.push({
        action: insight.recommendation,
        expectedImpact: `Mejorar ${insight.category}`,
        priority: "high",
      });
    });

    // Basado en patrones
    if (patterns.bestContentType !== "reel") {
      recommendations.push({
        action: "Incrementa la producción de Reels",
        expectedImpact: "Mayor alcance orgánico (los Reels tienen 2-3x más reach)",
        priority: "medium",
      });
    }

    if (patterns.avgEngagementRate < 2) {
      recommendations.push({
        action: "Implementa estrategia de engagement en los primeros 60 minutos",
        expectedImpact: "El algoritmo prioriza contenido con engagement temprano",
        priority: "high",
      });
    }

    return recommendations.slice(0, 5);
  }

  /**
   * Calcula score general
   */
  private calculateOverallScore(metrics: any, patterns: any, postAnalysis: any[]): number {
    let score = 50; // Base

    // Engagement rate (0-25 puntos)
    if (metrics.engagementRate > 3) score += 25;
    else if (metrics.engagementRate > 1) score += 15;
    else if (metrics.engagementRate > 0.5) score += 5;

    // Growth rate (0-25 puntos)
    if (patterns.growthRate > 2) score += 25;
    else if (patterns.growthRate > 0) score += 15;
    else if (patterns.growthRate > -2) score += 5;

    // Consistencia (0-25 puntos)
    if (postAnalysis.length >= 15) score += 25;
    else if (postAnalysis.length >= 8) score += 15;
    else if (postAnalysis.length >= 4) score += 5;

    // Performance promedio de posts (0-25 puntos)
    const avgPostScore = postAnalysis.length > 0
      ? postAnalysis.reduce((sum, p) => sum + p.performanceScore, 0) / postAnalysis.length
      : 0;
    score += (avgPostScore / 100) * 25;

    return Math.min(100, Math.max(0, Math.round(score)));
  }

  /**
   * Genera resumen ejecutivo
   */
  private generateSummary(score: number, insights: PerformanceInsight[], patterns: any): string {
    const scoreLabel = score >= 80 ? "Excelente" : score >= 60 ? "Bueno" : score >= 40 ? "Regular" : "Necesita mejora";

    const topInsight = insights.find((i) => i.impact === "high")?.title || "Sin insights críticos";

    return `Rendimiento ${scoreLabel.toLowerCase()} (${score}/100). ${topInsight}. Tu mejor contenido es ${patterns.bestContentType}, publica los ${patterns.bestDayOfWeek} a las ${patterns.bestPostingTime}.`;
  }

  /**
   * Guarda aprendizajes en la base de datos
   */
  private async saveLearnings(
    userId: string,
    postAnalysis: any[],
    insights: PerformanceInsight[]
  ): Promise<void> {
    // Guardar learning por post
    for (const post of postAnalysis.slice(0, 5)) {
      const learnings = insights
        .filter((i) => i.category === "content" || i.category === "engagement")
        .map((i) => ({
          type: i.type as "success" | "improvement" | "insight" | "warning",
          category: i.category as any,
          title: i.title,
          description: i.description,
          impact: i.impact,
          recommendation: i.recommendation,
        }));

      if (learnings.length > 0) {
        await learningMemory.createLearning(userId, {
          postId: post.id,
          pillar: post.pillar,
          contentType: post.contentType,
          platform: post.platform,
          performanceScore: post.performanceScore,
          metrics: post.metrics as any,
          learnings,
        });
      }
    }
  }

  /**
   * Compara rendimiento entre dos períodos
   */
  async comparePeriods(
    userId: string,
    currentMetrics: { instagram: any; facebook: any },
    previousMetrics: { instagram: any; facebook: any }
  ): Promise<{
    summary: string;
    improvements: string[];
    declines: string[];
    recommendations: string[];
  }> {
    const current = this.aggregateMetrics(currentMetrics.instagram, currentMetrics.facebook);
    const previous = this.aggregateMetrics(previousMetrics.instagram, previousMetrics.facebook);

    const improvements: string[] = [];
    const declines: string[] = [];

    if (current.engagementRate > previous.engagementRate) {
      improvements.push(`Engagement mejoró de ${previous.engagementRate.toFixed(2)}% a ${current.engagementRate.toFixed(2)}%`);
    } else {
      declines.push(`Engagement bajó de ${previous.engagementRate.toFixed(2)}% a ${current.engagementRate.toFixed(2)}%`);
    }

    if (current.growthRate > previous.growthRate) {
      improvements.push(`Crecimiento mejoró (${current.growthRate}% vs ${previous.growthRate}%)`);
    } else {
      declines.push(`Crecimiento se desaceleró`);
    }

    if (current.totalReach > previous.totalReach) {
      improvements.push(`Alcance aumentó ${((current.totalReach - previous.totalReach) / previous.totalReach * 100).toFixed(1)}%`);
    }

    return {
      summary: improvements.length > declines.length
        ? "El rendimiento general mejoró respecto al período anterior"
        : "Se detectaron áreas que necesitan atención",
      improvements,
      declines,
      recommendations: declines.length > 0
        ? ["Revisa tu estrategia de contenido", "Aumenta la frecuencia de publicación", "Optimiza horarios de posting"]
        : ["Continúa con la estrategia actual", "Experimenta con nuevos formatos"],
    };
  }
}

// Tipos para la respuesta raw de la IA
interface RawInsightsResponse {
  insights: Array<{
    type?: string;
    category?: string;
    title: string;
    description: string;
    impact?: string;
    recommendation?: string;
  }>;
}

function isInsightType(value: string | undefined): value is PerformanceInsight["type"] {
  return value === "success" || value === "improvement" || value === "opportunity" || value === "warning";
}

function isInsightCategory(value: string | undefined): value is PerformanceInsight["category"] {
  return value === "engagement" || value === "reach" || value === "timing" || value === "content" || value === "audience" || value === "growth";
}

function isImpact(value: string | undefined): value is PerformanceInsight["impact"] {
  return value === "high" || value === "medium" || value === "low";
}

// Exportar tipos para uso externo
export type { PerformanceInsight, PerformanceReport, PostPerformance, PerformanceAnalysisInput, RawInsightsResponse };

// Singleton instance
export const performanceAnalystAgent = new PerformanceAnalystAgent();
