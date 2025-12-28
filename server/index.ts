import express from "express";
import next from "next";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { handleWooCommerceWebhook } from "./woocommerce/webhookHandler";
import { getMetaAuthUrl, handleMetaCallback, getSocialConnections, disconnectSocial } from "./meta/oauthHandler";
import { db } from "./db";
import { subscriptions, users, PLAN_MAP } from "../shared/models/auth";
import { eq, desc } from "drizzle-orm";

const dev = process.env.NODE_ENV !== "production";
const hostname = "0.0.0.0";
const port = parseInt(process.env.PORT || "5000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

async function main() {
  await app.prepare();

  const server = express();
  
  server.set("trust proxy", 1);
  
  server.post("/api/webhooks/woocommerce", 
    express.raw({ type: "application/json" }), 
    handleWooCommerceWebhook
  );

  server.use(express.json());

  await setupAuth(server);
  registerAuthRoutes(server);

  server.get("/api/auth/instagram/connect", isAuthenticated, getMetaAuthUrl);
  server.get("/api/auth/facebook/connect", isAuthenticated, getMetaAuthUrl);
  server.get("/api/auth/instagram/callback", isAuthenticated, handleMetaCallback);
  server.get("/api/auth/facebook/callback", isAuthenticated, handleMetaCallback);
  server.get("/api/social/connections", isAuthenticated, getSocialConnections);
  server.delete("/api/social/instagram/disconnect", isAuthenticated, disconnectSocial);
  server.delete("/api/social/facebook/disconnect", isAuthenticated, disconnectSocial);

  server.get("/api/billing/subscription", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      const userSubscriptions = await db.select()
        .from(subscriptions)
        .where(eq(subscriptions.userId, userId))
        .orderBy(desc(subscriptions.createdAt))
        .limit(1);

      if (userSubscriptions.length === 0) {
        res.json({ 
          hasSubscription: false, 
          subscription: null,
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

  server.use((req, res) => {
    return handle(req, res);
  });

  server.listen(port, hostname, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
  });
}

main().catch((err) => {
  console.error("Error starting server:", err);
  process.exit(1);
});
