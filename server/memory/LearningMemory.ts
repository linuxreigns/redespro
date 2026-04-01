import { db } from "../db";
import {
  agentLearnings,
  type AgentLearning,
  type InsertAgentLearning,
  type LearningItem,
  type PostMetrics,
} from "../../shared/models/agent-learnings";
import { eq, and, desc, sql } from "drizzle-orm";

/**
 * LearningMemory — Gestiona el aprendizaje de los agentes
 * 
 * Este servicio almacena y consulta los aprendizajes derivados
 * del rendimiento de las publicaciones.
 */
export class LearningMemory {
  /**
   * Registra un nuevo aprendizaje
   */
  async createLearning(
    userId: string,
    data: {
      postId?: string;
      strategyId?: string;
      pillar?: string;
      contentType?: string;
      platform?: string;
      performanceScore?: number;
      metrics?: PostMetrics;
      learnings: LearningItem[];
    }
  ): Promise<AgentLearning> {
    const [learning] = await db
      .insert(agentLearnings)
      .values({
        userId,
        postId: data.postId,
        strategyId: data.strategyId,
        pillar: data.pillar,
        contentType: data.contentType,
        platform: data.platform,
        performanceScore: data.performanceScore,
        metrics: data.metrics,
        learnings: data.learnings,
      })
      .returning();

    return learning;
  }

  /**
   * Obtiene aprendizajes de un usuario
   */
  async getLearnings(
    userId: string,
    options?: {
      pillar?: string;
      platform?: string;
      limit?: number;
    }
  ): Promise<AgentLearning[]> {
    const conditions = [eq(agentLearnings.userId, userId)];

    if (options?.pillar) {
      conditions.push(eq(agentLearnings.pillar, options.pillar));
    }

    if (options?.platform) {
      conditions.push(eq(agentLearnings.platform, options.platform));
    }

    return db
      .select()
      .from(agentLearnings)
      .where(and(...conditions))
      .orderBy(desc(agentLearnings.createdAt))
      .limit(options?.limit || 50);
  }

  /**
   * Obtiene aprendizajes de un post específico
   */
  async getLearningByPostId(postId: string): Promise<AgentLearning | null> {
    const [learning] = await db
      .select()
      .from(agentLearnings)
      .where(eq(agentLearnings.postId, postId))
      .limit(1);

    return learning || null;
  }

  /**
   * Obtiene aprendizajes por pilar
   */
  async getLearningsByPillar(userId: string, pillar: string): Promise<AgentLearning[]> {
    return db
      .select()
      .from(agentLearnings)
      .where(
        and(
          eq(agentLearnings.userId, userId),
          eq(agentLearnings.pillar, pillar)
        )
      )
      .orderBy(desc(agentLearnings.createdAt));
  }

  /**
   * Obtiene los mejores aprendizajes (alto rendimiento)
   */
  async getTopPerformers(userId: string, limit: number = 10): Promise<AgentLearning[]> {
    return db
      .select()
      .from(agentLearnings)
      .where(
        and(
          eq(agentLearnings.userId, userId),
          sql`${agentLearnings.performanceScore} >= 70`
        )
      )
      .orderBy(desc(agentLearnings.performanceScore))
      .limit(limit);
  }

  /**
   * Obtiene aprendizajes que necesitan mejora (bajo rendimiento)
   */
  async getImprovementAreas(userId: string, limit: number = 10): Promise<AgentLearning[]> {
    return db
      .select()
      .from(agentLearnings)
      .where(
        and(
          eq(agentLearnings.userId, userId),
          sql`${agentLearnings.performanceScore} < 50`
        )
      )
      .orderBy(sql`${agentLearnings.performanceScore} ASC`)
      .limit(limit);
  }

  /**
   * Marca un aprendizaje como aplicado
   */
  async markAsApplied(learningId: string, appliedToPostIds: string[]): Promise<AgentLearning | null> {
    const [updated] = await db
      .update(agentLearnings)
      .set({
        appliedAt: new Date(),
        appliedToPostIds,
      })
      .where(eq(agentLearnings.id, learningId))
      .returning();

    return updated;
  }

  /**
   * Obtiene estadísticas de aprendizaje por pilar
   */
  async getStatsByPillar(userId: string): Promise<Record<string, { count: number; avgScore: number }>> {
    const results = await db
      .select({
        pillar: agentLearnings.pillar,
        count: sql<number>`COUNT(*)`.mapWith(Number),
        avgScore: sql<number>`AVG(${agentLearnings.performanceScore})`.mapWith(Number),
      })
      .from(agentLearnings)
      .where(eq(agentLearnings.userId, userId))
      .groupBy(agentLearnings.pillar);

    const stats: Record<string, { count: number; avgScore: number }> = {};
    for (const result of results) {
      if (result.pillar) {
        stats[result.pillar] = {
          count: result.count,
          avgScore: result.avgScore || 0,
        };
      }
    }

    return stats;
  }

  /**
   * Obtiene el rendimiento promedio por plataforma
   */
  async getAvgPerformanceByPlatform(userId: string): Promise<Record<string, number>> {
    const results = await db
      .select({
        platform: agentLearnings.platform,
        avgScore: sql<number>`AVG(${agentLearnings.performanceScore})`.mapWith(Number),
      })
      .from(agentLearnings)
      .where(eq(agentLearnings.userId, userId))
      .groupBy(agentLearnings.platform);

    const stats: Record<string, number> = {};
    for (const result of results) {
      if (result.platform) {
        stats[result.platform] = result.avgScore || 0;
      }
    }

    return stats;
  }

  /**
   * Elimina aprendizajes antiguos (opcional, para mantenimiento)
   */
  async deleteOldLearnings(userId: string, olderThanDays: number = 90): Promise<void> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    await db
      .delete(agentLearnings)
      .where(
        and(
          eq(agentLearnings.userId, userId),
          sql`${agentLearnings.createdAt} < ${cutoffDate}`
        )
      );
  }

  /**
   * Busca aprendizajes por tipo
   */
  async getLearningsByType(
    userId: string,
    type: LearningItem["type"]
  ): Promise<AgentLearning[]> {
    const allLearnings = await this.getLearnings(userId);
    
    return allLearnings.filter((learning) => {
      if (!learning.learnings) return false;
      return learning.learnings.some((item) => item.type === type);
    });
  }

  /**
   * Obtiene insights agregados por categoría
   */
  async getInsightsByCategory(userId: string): Promise<
    Record<string, { successes: number; improvements: number; total: number }>
  > {
    const allLearnings = await this.getLearnings(userId);
    
    const insights: Record<string, { successes: number; improvements: number; total: number }> = {};

    for (const learning of allLearnings) {
      if (!learning.learnings) continue;

      for (const item of learning.learnings) {
        if (!insights[item.category]) {
          insights[item.category] = { successes: 0, improvements: 0, total: 0 };
        }

        insights[item.category].total++;
        
        if (item.type === "success") {
          insights[item.category].successes++;
        } else if (item.type === "improvement") {
          insights[item.category].improvements++;
        }
      }
    }

    return insights;
  }
}

// Singleton instance
export const learningMemory = new LearningMemory();
