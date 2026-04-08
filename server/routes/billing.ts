import type { Express, Request, Response } from "express";
import { isAuthenticated, verifyCsrfToken } from "../middleware/auth";
import { db } from "../db";
import { users, PLAN_MAP, TRIAL_DURATION_DAYS, wooSubscriptions } from "../../shared/models/auth";
import { eq, desc, and } from "drizzle-orm";
import type { PlanType } from "../../shared/models/auth";

/**
 * Billing Routes — Gestión de suscripciones y upgrades
 */
export function registerBillingRoutes(app: Express) {
  app.get("/api/billing/subscription", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const userRecord = await db.select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      const user = userRecord[0];
      const trialStartedAt = user?.trialStartedAt || user?.createdAt || new Date();
      const trialEndDate = new Date(trialStartedAt);
      trialEndDate.setDate(trialEndDate.getDate() + TRIAL_DURATION_DAYS);

      const now = new Date();
      const daysRemaining = Math.max(0, Math.ceil((trialEndDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
      const isTrialExpired = daysRemaining === 0;

      const userSubscriptions = await db.select()
        .from(wooSubscriptions)
        .where(eq(wooSubscriptions.userId, userId))
        .orderBy(desc(wooSubscriptions.createdAt))
        .limit(1);

      const hasActiveSubscription = userSubscriptions.length > 0 &&
        userSubscriptions[0].status === "active";

      const trial = {
        startedAt: trialStartedAt,
        endsAt: trialEndDate,
        daysRemaining,
        isActive: !isTrialExpired && !hasActiveSubscription,
      };

      if (userSubscriptions.length === 0) {
        res.json({
          hasSubscription: false,
          subscription: null,
          trial,
          plans: Object.entries(PLAN_MAP).map(([productId, plan]) => ({
            productId: parseInt(productId),
            ...plan
          }))
        });
        return;
      }

      const subscription = userSubscriptions[0];
      res.json({
        hasSubscription: true,
        subscription: {
          id: subscription.id,
          plan: subscription.plan,
          interval: subscription.interval,
          status: subscription.status,
          priceAmount: subscription.priceAmount,
          currency: subscription.currency,
          currentPeriodStart: subscription.currentPeriodStart,
          currentPeriodEnd: subscription.currentPeriodEnd,
          cancelAt: subscription.cancelAt,
        },
        trial,
        plans: Object.entries(PLAN_MAP).map(([productId, plan]) => ({
          productId: parseInt(productId),
          ...plan
        }))
      });
    } catch (error) {
      console.error("Error fetching subscription:", error);
      res.status(500).json({ error: "Failed to fetch subscription" });
    }
  });

  // ==================== GET UPGRADE URL ====================
  app.get("/api/billing/upgrade-url", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { plan, interval } = req.query;
      const targetPlan = plan as string || "crece";
      const targetInterval = interval as string || "monthly";

      // Find product ID for the selected plan
      const productEntry = Object.entries(PLAN_MAP).find(([_, config]) => 
        config.plan === targetPlan && config.interval === targetInterval
      );

      if (!productEntry) {
        return res.status(400).json({ error: "Plan no encontrado" });
      }

      const productId = productEntry[0];
      const wooUrl = process.env.NEXT_PUBLIC_WC_STORE_URL || "https://redespro.app";
      const upgradeUrl = `${wooUrl}/producto/${productId}`;

      res.json({ upgradeUrl, productId, plan: targetPlan, interval: targetInterval });
    } catch (error) {
      console.error("Error generating upgrade URL:", error);
      res.status(500).json({ error: "Error al generar URL de upgrade" });
    }
  });

  // ==================== CANCEL SUBSCRIPTION ====================
  app.post("/api/billing/cancel", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { reason } = req.body;

      // Find active subscription
      const [activeSubscription] = await db.select()
        .from(wooSubscriptions)
        .where(and(
          eq(wooSubscriptions.userId, userId),
          eq(wooSubscriptions.status, "active")
        ))
        .limit(1);

      if (!activeSubscription) {
        return res.status(404).json({ error: "No hay suscripción activa" });
      }

      // Update subscription status
      await db.update(wooSubscriptions)
        .set({
          status: "cancelled",
          cancelAt: new Date(),
          metadata: {
            ...((activeSubscription.metadata as object) || {}),
            cancelReason: reason,
            cancelledBy: "user",
          },
        })
        .where(eq(wooSubscriptions.id, activeSubscription.id));

      console.log(`Subscription ${activeSubscription.id} cancelled by user ${userId}`);

      res.json({ 
        success: true, 
        message: "Suscripción cancelada exitosamente",
        subscriptionId: activeSubscription.id,
      });
    } catch (error) {
      console.error("Error cancelling subscription:", error);
      res.status(500).json({ error: "Error al cancelar suscripción" });
    }
  });

  // ==================== GET USAGE STATS ====================
  app.get("/api/billing/usage", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { startOfMonth, endOfMonth } = await import("date-fns");
      const { scheduledPosts, userMedia, socialConnections } = await import("../../shared/models/auth");
      const { count, gte } = await import("drizzle-orm");

      const now = new Date();
      const monthStart = startOfMonth(now);

      // Count posts this month
      const postsCount = await db
        .select({ count: count() })
        .from(scheduledPosts)
        .where(
          and(
            eq(scheduledPosts.userId, userId),
            gte(scheduledPosts.createdAt, monthStart)
          )
        );

      // Count media files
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

      // Get current subscription
      const [subscription] = await db.select()
        .from(wooSubscriptions)
        .where(and(
          eq(wooSubscriptions.userId, userId),
          eq(wooSubscriptions.status, "active")
        ))
        .limit(1);

      const planName = subscription?.plan || "emprende";

      res.json({
        usage: {
          postsThisMonth: postsCount[0]?.count || 0,
          mediaFilesThisMonth: mediaCount[0]?.count || 0,
          socialAccountsCount: socialCount[0]?.count || 0,
        },
        plan: planName,
        period: {
          start: monthStart.toISOString(),
          end: endOfMonth(now).toISOString(),
        },
      });
    } catch (error) {
      console.error("Error fetching usage:", error);
      res.status(500).json({ error: "Error al obtener uso" });
    }
  });
}
