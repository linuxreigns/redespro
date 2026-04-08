import type { Express, Request, Response } from "express";
import { isAuthenticated } from "../middleware/auth";
import { wooCommerceService } from "../services/woocommerceService";
import { db } from "../db";
import { users, scheduledPosts, userMedia, socialConnections, wooSubscriptions } from "../../shared/models/auth";
import { eq, and, gte, sql, count } from "drizzle-orm";
import { startOfMonth, endOfMonth } from "date-fns";
import type { PlanName } from "../../lib/plan-config";

/**
 * Rutas de suscripciones - Integración con WooCommerce
 * Endpoints para obtener información de suscripciones desde WooCommerce
 */

/**
 * Calculate monthly usage for a user
 */
async function calculateUserUsage(userId: string) {
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  // Count posts published/scheduled this month
  const postsCount = await db
    .select({ count: count() })
    .from(scheduledPosts)
    .where(
      and(
        eq(scheduledPosts.userId, userId),
        gte(scheduledPosts.createdAt, monthStart)
      )
    );

  // Count media files uploaded this month
  const mediaCount = await db
    .select({ count: count() })
    .from(userMedia)
    .where(
      and(
        eq(userMedia.userId, userId),
        gte(userMedia.createdAt, monthStart)
      )
    );

  // Count social accounts
  const socialCount = await db
    .select({ count: count() })
    .from(socialConnections)
    .where(eq(socialConnections.userId, userId));

  // Get AI usage from posts metadata (captions and images generated)
  const postsWithAI = await db
    .select({
      metadata: scheduledPosts.metadata,
    })
    .from(scheduledPosts)
    .where(
      and(
        eq(scheduledPosts.userId, userId),
        gte(scheduledPosts.createdAt, monthStart)
      )
    );

  let aiCaptionsCount = 0;
  let aiImagesCount = 0;

  postsWithAI.forEach((post) => {
    if (post.metadata && typeof post.metadata === 'object') {
      const meta = post.metadata as any;
      if (meta.aiGenerated?.caption) aiCaptionsCount++;
      if (meta.aiGenerated?.image) aiImagesCount++;
    }
  });

  return {
    postsThisMonth: postsCount[0]?.count || 0,
    aiCaptionsThisMonth: aiCaptionsCount,
    aiImagesThisMonth: aiImagesCount,
    brandsCount: 1, // Default to 1 (multi-brand not implemented yet)
    usersCount: 1, // Default to 1 (multi-user not implemented yet)
    socialAccountsCount: socialCount[0]?.count || 0,
    libraryFilesCount: mediaCount[0]?.count || 0,
  };
}

export function registerSubscriptionRoutes(app: Express) {
  // ==================== GET CURRENT SUBSCRIPTION ====================
  app.get("/api/subscription/me", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      // Obtener email del usuario
      const [user] = await db
        .select({ email: users.email })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (!user?.email) {
        return res.status(404).json({ error: "Usuario no encontrado" });
      }

      // Obtener suscripción desde WooCommerce
      const subscription = await wooCommerceService.getSubscriptionByUserEmail(user.email);

      if (!subscription) {
        return res.json({
          subscription: null,
          plan: "emprende",
          status: "no_subscription",
          message: "No tienes una suscripción activa. Usando plan EMPRENDE por defecto.",
        });
      }

      res.json({
        subscription,
        plan: subscription.plan,
        status: subscription.status,
        billingCycle: subscription.billingCycle,
        currentPeriodEnd: subscription.currentPeriodEnd,
        nextPaymentDate: subscription.nextPaymentDate,
      });
    } catch (error) {
      console.error("Error getting subscription:", error);
      res.status(500).json({ error: "Error al obtener suscripción" });
    }
  });

  // ==================== GET AVAILABLE PLANS ====================
  app.get("/api/subscription/plans", async (req: Request, res: Response) => {
    try {
      const plans = await wooCommerceService.getAvailablePlans();

      res.json({
        plans: plans.map((plan) => ({
          id: plan.id,
          name: plan.name,
          description: plan.description?.replace(/<[^>]*>/g, '') || '', // Strip HTML
          price: plan.price,
          regularPrice: plan.regularPrice,
          salePrice: plan.salePrice,
          billingPeriod: plan.billingPeriod,
          billingInterval: plan.billingInterval,
          trialLength: plan.trialLength,
          trialPeriod: plan.trialPeriod,
          inStock: plan.inStock,
          images: plan.images,
        })),
      });
    } catch (error) {
      console.error("Error getting plans:", error);
      res.status(500).json({ error: "Error al obtener planes" });
    }
  });

  // ==================== GET SUBSCRIPTION BY ID ====================
  app.get("/api/subscription/:id", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const subscription = await wooCommerceService.getSubscriptionByWooId(id);

      if (!subscription) {
        return res.status(404).json({ error: "Suscripción no encontrada" });
      }

      res.json(subscription);
    } catch (error) {
      console.error("Error getting subscription:", error);
      res.status(500).json({ error: "Error al obtener suscripción" });
    }
  });

  // ==================== GET USAGE ====================
  app.get("/api/subscription/usage", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const usage = await calculateUserUsage(userId);

      res.json({ usage });
    } catch (error) {
      console.error("Error getting usage:", error);
      res.status(500).json({ error: "Error al obtener uso" });
    }
  });

  // ==================== GET LIMITS ====================
  app.get("/api/subscription/limits", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      // Get user's subscription
      const [user] = await db
        .select({ email: users.email })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (!user?.email) {
        return res.status(404).json({ error: "Usuario no encontrado" });
      }

      const subscription = await wooCommerceService.getSubscriptionByUserEmail(user.email);
      const planName = (subscription?.plan || "emprende") as PlanName;

      // Import plan config (dynamic import to avoid circular dependency)
      const { PLAN_CONFIGS } = await import("../../lib/plan-config");
      const planConfig = PLAN_CONFIGS[planName] || PLAN_CONFIGS.emprende;

      res.json({
        plan: planName,
        limits: planConfig.limits,
        features: planConfig.features,
      });
    } catch (error) {
      console.error("Error getting limits:", error);
      res.status(500).json({ error: "Error al obtener límites" });
    }
  });
}
