import type { Express, Request, Response } from "express";
import { isAuthenticated, verifyCsrfToken } from "../middleware/auth";
import { businessMemory } from "../memory/index.js";

/**
 * Rutas API para migración de onboarding
 * 
 * Permite migrar los datos de onboarding desde localStorage a la base de datos
 */

interface OnboardingData {
  businessProfile: {
    businessType: string;
    businessDescription: string;
    city: string;
    objective: "mensajes" | "visitas" | "ventas";
    whatsappActive: boolean;
  };
  brandRules: {
    tone: "cercano" | "profesional";
    ctaPreference: "whatsapp" | "dm" | "agenda" | "website";
    excludedWords: string[];
  };
  contentSource: {
    type: "existing" | "upload";
    uploadedFiles: string[];
  };
  contentLibrary: {
    hasPhotos: boolean;
    hasPromotion: boolean;
    hasLogo: boolean;
  };
  onboardingCompleted: boolean;
  businessName: string;
}

export function registerOnboardingMigrationRoutes(app: Express) {
  /**
   * POST /api/onboarding/migrate
   * Migra los datos de onboarding desde localStorage a la base de datos
   */
  app.post("/api/onboarding/migrate", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const onboardingData: OnboardingData = req.body;

      if (!onboardingData || !onboardingData.businessName) {
        return res.status(400).json({
          error: "Datos inválidos",
          message: "No se recibieron datos de onboarding válidos",
        });
      }

      // Mapear datos del onboarding al formato del business profile
      const profileData = {
        businessName: onboardingData.businessName,
        businessType: onboardingData.businessProfile.businessType,
        businessDescription: onboardingData.businessProfile.businessDescription,
        city: onboardingData.businessProfile.city,
        country: "Panamá", // Default, se podría hacer más inteligente
        brandTone: onboardingData.brandRules.tone,
        ctaPreference: onboardingData.brandRules.ctaPreference,
        excludedWords: onboardingData.brandRules.excludedWords,
        goals: [], // Se podrían inferir del objective
        whatsappNumber: onboardingData.businessProfile.whatsappActive ? "" : undefined,
      };

      // Crear o actualizar el perfil
      const profile = await businessMemory.upsertProfile(userId, profileData);

      res.json({
        success: true,
        message: "Onboarding migrado exitosamente",
        profile: {
          id: profile.id,
          businessName: profile.businessName,
          businessType: profile.businessType,
          city: profile.city,
          createdAt: profile.createdAt,
        },
      });
    } catch (error) {
      console.error("[Onboarding Migration] Error:", error);
      res.status(500).json({
        error: "Error al migrar onboarding",
        message: error instanceof Error ? error.message : "Error interno",
      });
    }
  });

  /**
   * GET /api/onboarding/status
   * Verifica si el usuario tiene onboarding completado en BD
   */
  app.get("/api/onboarding/status", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const profile = await businessMemory.getProfile(userId);
      const isComplete = await businessMemory.isProfileComplete(userId);

      res.json({
        hasProfile: !!profile,
        isComplete,
        profile: profile
          ? {
              id: profile.id,
              businessName: profile.businessName,
              businessType: profile.businessType,
              city: profile.city,
              createdAt: profile.createdAt,
            }
          : null,
      });
    } catch (error) {
      console.error("[Onboarding Status] Error:", error);
      res.status(500).json({ error: "Error al verificar estado" });
    }
  });

  /**
   * POST /api/onboarding/complete
   * Completa el onboarding creando el perfil y generando la estrategia inicial
   */
  app.post("/api/onboarding/complete", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const onboardingData: OnboardingData = req.body;

      if (!onboardingData || !onboardingData.businessName) {
        return res.status(400).json({
          error: "Datos inválidos",
          message: "No se recibieron datos de onboarding válidos",
        });
      }

      // Crear perfil de negocio
      const profile = await businessMemory.upsertProfile(userId, {
        businessName: onboardingData.businessName,
        businessType: onboardingData.businessProfile.businessType,
        businessDescription: onboardingData.businessProfile.businessDescription,
        city: onboardingData.businessProfile.city,
        country: "Panamá",
        brandTone: onboardingData.brandRules.tone,
        ctaPreference: onboardingData.brandRules.ctaPreference,
        excludedWords: onboardingData.brandRules.excludedWords,
        goals: [
          onboardingData.businessProfile.objective === "mensajes"
            ? "Generar mensajes y consultas"
            : onboardingData.businessProfile.objective === "visitas"
            ? "Aumentar visitas al perfil"
            : "Impulsar ventas directas",
        ],
      });

      // NOTA: La generación de estrategia se hace en un endpoint separado
      // para permitir que el usuario la revise antes de activarla

      res.json({
        success: true,
        message: "Onboarding completado exitosamente",
        profile: {
          id: profile.id,
          businessName: profile.businessName,
          businessType: profile.businessType,
          city: profile.city,
        },
        nextStep: "generate-strategy",
        nextStepUrl: "/api/agents/strategist/generate",
      });
    } catch (error) {
      console.error("[Onboarding Complete] Error:", error);
      res.status(500).json({
        error: "Error al completar onboarding",
        message: error instanceof Error ? error.message : "Error interno",
      });
    }
  });
}
