import type { Express, Request, Response } from "express";
import { isAuthenticated } from "../middleware/auth";
import { wooCommerceService } from "../services/woocommerceService";
import { db } from "../db";
import { users } from "../../shared/models/auth";
import { eq } from "drizzle-orm";

/**
 * Rutas de suscripciones - Integración con WooCommerce
 * Endpoints para obtener información de suscripciones desde WooCommerce
 */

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
}
