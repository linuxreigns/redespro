import { db } from "../db";
import {
  contentStrategies,
  type ContentStrategy,
  type InsertContentStrategy,
  type StrategyPillar,
  type BestPostingTimes,
  type HashtagStrategy,
} from "../../shared/models/content-strategy";
import { agentLearnings } from "../../shared/models/agent-learnings";
import { eq, and, desc } from "drizzle-orm";

/**
 * StrategyMemory — Gestiona las estrategias de contenido persistentes
 * 
 * Este servicio permite a los agentes crear, actualizar y consultar
 * las estrategias de contenido de cada negocio.
 */
export class StrategyMemory {
  /**
   * Obtiene la estrategia activa de un usuario
   */
  async getActiveStrategy(userId: string): Promise<ContentStrategy | null> {
    const [strategy] = await db
      .select()
      .from(contentStrategies)
      .where(
        and(
          eq(contentStrategies.userId, userId),
          eq(contentStrategies.status, "active")
        )
      )
      .orderBy(desc(contentStrategies.version))
      .limit(1);

    return strategy || null;
  }

  /**
   * Obtiene una estrategia por ID
   */
  async getStrategyById(strategyId: string): Promise<ContentStrategy | null> {
    const [strategy] = await db
      .select()
      .from(contentStrategies)
      .where(eq(contentStrategies.id, strategyId))
      .limit(1);

    return strategy || null;
  }

  /**
   * Obtiene todas las estrategias de un usuario (histórico)
   */
  async getAllStrategies(userId: string): Promise<ContentStrategy[]> {
    return db
      .select()
      .from(contentStrategies)
      .where(eq(contentStrategies.userId, userId))
      .orderBy(desc(contentStrategies.version));
  }

  /**
   * Crea una nueva estrategia
   */
  async createStrategy(
    userId: string,
    data: {
      pillars: StrategyPillar[];
      postingFrequency?: number;
      bestPostingTimes?: BestPostingTimes;
      toneGuidelines?: string;
      visualGuidelines?: string;
      hashtagStrategy?: HashtagStrategy;
      businessProfileId?: string;
      notes?: string;
    }
  ): Promise<ContentStrategy> {
    const [strategy] = await db
      .insert(contentStrategies)
      .values({
        userId,
        businessProfileId: data.businessProfileId,
        pillars: data.pillars,
        postingFrequency: data.postingFrequency || 5, // 5 posts/semana por defecto
        bestPostingTimes: data.bestPostingTimes,
        toneGuidelines: data.toneGuidelines,
        visualGuidelines: data.visualGuidelines,
        hashtagStrategy: data.hashtagStrategy,
        status: "draft",
        version: 1,
        generatedBy: "agent:strategist",
        notes: data.notes,
      })
      .returning();

    return strategy;
  }

  /**
   * Actualiza una estrategia existente
   */
  async updateStrategy(
    strategyId: string,
    updates: Partial<ContentStrategy>
  ): Promise<ContentStrategy | null> {
    const existing = await this.getStrategyById(strategyId);
    if (!existing) {
      return null;
    }

    const [updated] = await db
      .update(contentStrategies)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(contentStrategies.id, strategyId))
      .returning();

    return updated;
  }

  /**
   * Activa una estrategia (y desactiva las demás)
   */
  async activateStrategy(strategyId: string, userId: string): Promise<ContentStrategy | null> {
    // Desactivar todas las estrategias activas
    await db
      .update(contentStrategies)
      .set({ status: "archived" })
      .where(
        and(
          eq(contentStrategies.userId, userId),
          eq(contentStrategies.status, "active")
        )
      );

    // Activar la estrategia seleccionada
    const [activated] = await db
      .update(contentStrategies)
      .set({ status: "active" })
      .where(eq(contentStrategies.id, strategyId))
      .returning();

    return activated;
  }

  /**
   * Crea una nueva versión de una estrategia existente
   */
  async createNewVersion(
    existingStrategyId: string,
    userId: string,
    updates: {
      pillars?: StrategyPillar[];
      postingFrequency?: number;
      bestPostingTimes?: BestPostingTimes;
      notes?: string;
    }
  ): Promise<ContentStrategy> {
    const existing = await this.getStrategyById(existingStrategyId);
    if (!existing) {
      throw new Error("Strategy not found");
    }

    const newVersion = (existing.version ?? 0) + 1;

    const [strategy] = await db
      .insert(contentStrategies)
      .values({
        userId,
        businessProfileId: existing.businessProfileId,
        pillars: updates.pillars ? updates.pillars : existing.pillars,
        postingFrequency: updates.postingFrequency ?? existing.postingFrequency,
        bestPostingTimes: updates.bestPostingTimes || existing.bestPostingTimes,
        toneGuidelines: existing.toneGuidelines,
        visualGuidelines: existing.visualGuidelines,
        hashtagStrategy: existing.hashtagStrategy,
        status: "draft",
        version: newVersion,
        previousVersionId: existing.id,
        generatedBy: "agent:strategist",
        notes: updates.notes || `Versión ${newVersion}`,
      })
      .returning();

    return strategy;
  }

  /**
   * Elimina una estrategia (solo si es draft)
   */
  async deleteStrategy(strategyId: string): Promise<void> {
    const strategy = await this.getStrategyById(strategyId);
    if (!strategy) {
      return;
    }

    if (strategy.status === "active") {
      throw new Error("Cannot delete active strategy. Archive it first.");
    }

    await db.delete(contentStrategies).where(eq(contentStrategies.id, strategyId));
  }

  /**
   * Obtiene la estrategia expirada (para regenerar)
   */
  async getExpiredStrategies(userId: string): Promise<ContentStrategy[]> {
    const now = new Date();
    const strategies = await db
      .select()
      .from(contentStrategies)
      .where(
        and(
          eq(contentStrategies.userId, userId),
          eq(contentStrategies.status, "active")
        )
      );
    
    // Filtrar las expiradas en código
    return strategies.filter((s) => s.expiresAt && s.expiresAt < now);
  }

  /**
   * Extiende la vigencia de una estrategia
   */
  async extendStrategy(strategyId: string, days: number = 30): Promise<ContentStrategy | null> {
    const strategy = await this.getStrategyById(strategyId);
    if (!strategy) {
      return null;
    }

    const currentExpiresAt = strategy.expiresAt || new Date();
    const newExpiresAt = new Date(currentExpiresAt.getTime() + days * 24 * 60 * 60 * 1000);

    return this.updateStrategy(strategyId, { expiresAt: newExpiresAt });
  }

  /**
   * Verifica si el usuario tiene una estrategia activa válida
   */
  async hasActiveStrategy(userId: string): Promise<boolean> {
    const strategy = await this.getActiveStrategy(userId);
    if (!strategy) {
      return false;
    }

    // Verificar si no ha expirado
    if (strategy.expiresAt && strategy.expiresAt < new Date()) {
      return false;
    }

    return true;
  }

  /**
   * Obtiene los pilares de la estrategia activa
   */
  async getActivePillars(userId: string): Promise<StrategyPillar[] | null> {
    const strategy = await this.getActiveStrategy(userId);
    return strategy?.pillars || null;
  }

  /**
   * Obtiene los mejores horarios de publicación
   */
  async getBestPostingTimes(userId: string): Promise<BestPostingTimes | null> {
    const strategy = await this.getActiveStrategy(userId);
    return strategy?.bestPostingTimes || null;
  }

  /**
   * Obtiene la estrategia de hashtags
   */
  async getHashtagStrategy(userId: string): Promise<HashtagStrategy | null> {
    const strategy = await this.getActiveStrategy(userId);
    return strategy?.hashtagStrategy || null;
  }
}

// Singleton instance
export const strategyMemory = new StrategyMemory();
