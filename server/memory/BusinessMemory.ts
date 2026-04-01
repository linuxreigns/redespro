import { db } from "../db";
import { businessProfiles, type BusinessProfile, type InsertBusinessProfile, type ContentPillar, type VisualStyle } from "../../shared/models/business-profile";
import { eq } from "drizzle-orm";

/**
 * BusinessMemory — Gestiona el contexto persistente del negocio
 * 
 * Este servicio permite a los agentes acceder y actualizar la información
 * del negocio de forma consistente.
 */
export class BusinessMemory {
  /**
   * Obtiene el perfil de negocio de un usuario
   */
  async getProfile(userId: string): Promise<BusinessProfile | null> {
    const [profile] = await db
      .select()
      .from(businessProfiles)
      .where(eq(businessProfiles.userId, userId))
      .limit(1);

    return profile || null;
  }

  /**
   * Crea o actualiza el perfil de negocio
   */
  async upsertProfile(userId: string, data: Partial<InsertBusinessProfile>): Promise<BusinessProfile> {
    const existing = await this.getProfile(userId);

    if (existing) {
      // Update
      const [updated] = await db
        .update(businessProfiles)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(businessProfiles.userId, userId))
        .returning();

      return updated;
    }

    // Create
    const [created] = await db
      .insert(businessProfiles)
      .values({
        userId,
        businessName: data.businessName || "Negocio",
        businessType: data.businessType || "general",
        businessDescription: data.businessDescription,
        city: data.city,
        country: data.country,
        targetAudience: data.targetAudience,
        brandTone: data.brandTone,
        contentPillars: data.contentPillars,
        visualStyle: data.visualStyle,
        goals: data.goals,
        excludedWords: data.excludedWords,
        ctaPreference: data.ctaPreference,
        whatsappNumber: data.whatsappNumber,
      })
      .returning();

    return created;
  }

  /**
   * Actualiza parcialmente el perfil
   */
  async updateProfile(userId: string, updates: Partial<BusinessProfile>): Promise<BusinessProfile | null> {
    const existing = await this.getProfile(userId);
    if (!existing) {
      return null;
    }

    const [updated] = await db
      .update(businessProfiles)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(businessProfiles.userId, userId))
      .returning();

    return updated;
  }

  /**
   * Obtiene o crea un perfil con valores por defecto
   */
  async getOrCreateProfile(
    userId: string,
    defaults?: Partial<InsertBusinessProfile>
  ): Promise<BusinessProfile> {
    const existing = await this.getProfile(userId);
    if (existing) {
      return existing;
    }

    return this.upsertProfile(userId, defaults || {});
  }

  /**
   * Actualiza los pilares de contenido
   */
  async updateContentPillars(userId: string, pillars: ContentPillar[]): Promise<BusinessProfile | null> {
    return this.updateProfile(userId, { contentPillars: pillars });
  }

  /**
   * Actualiza el estilo visual
   */
  async updateVisualStyle(userId: string, visualStyle: VisualStyle): Promise<BusinessProfile | null> {
    return this.updateProfile(userId, { visualStyle });
  }

  /**
   * Agrega un objetivo
   */
  async addGoal(userId: string, goal: string): Promise<BusinessProfile | null> {
    const profile = await this.getProfile(userId);
    if (!profile) {
      return null;
    }

    const currentGoals = profile.goals || [];
    if (!currentGoals.includes(goal)) {
      return this.updateProfile(userId, { goals: [...currentGoals, goal] });
    }

    return profile;
  }

  /**
   * Agrega una palabra excluida
   */
  async addExcludedWord(userId: string, word: string): Promise<BusinessProfile | null> {
    const profile = await this.getProfile(userId);
    if (!profile) {
      return null;
    }

    const currentWords = profile.excludedWords || [];
    if (!currentWords.includes(word)) {
      return this.updateProfile(userId, { excludedWords: [...currentWords, word] });
    }

    return profile;
  }

  /**
   * Elimina el perfil de negocio
   */
  async deleteProfile(userId: string): Promise<void> {
    await db.delete(businessProfiles).where(eq(businessProfiles.userId, userId));
  }

  /**
   * Verifica si el usuario tiene un perfil completo
   */
  async isProfileComplete(userId: string): Promise<boolean> {
    const profile = await this.getProfile(userId);
    if (!profile) {
      return false;
    }

    // Campos requeridos para considerar el perfil completo
    const requiredFields = [
      profile.businessName,
      profile.businessType,
      profile.businessDescription,
      profile.city,
      profile.brandTone,
    ];

    return requiredFields.every((field) => field !== null && field !== undefined && field !== "");
  }
}

// Singleton instance
export const businessMemory = new BusinessMemory();
