import type { Express, Request, Response } from "express";
import { isAuthenticated } from "../middleware/auth";
import { db } from "../db";
import { users, PLAN_MAP, TRIAL_DURATION_DAYS, wooSubscriptions } from "../../shared/models/auth";
import { eq, desc } from "drizzle-orm";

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
}
