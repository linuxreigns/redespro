import express from "express";
import next from "next";
import fileUpload from "express-fileupload";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { handleWooCommerceWebhook } from "./woocommerce/webhookHandler";
import { getMetaAuthUrl, handleMetaCallback, getSocialConnections, disconnectSocial } from "./meta/oauthHandler";
import { getAllSocialInsights } from "./meta/insightsService";
import { createPost, getUserPosts, updatePost, deletePost, publishScheduledPost, processPendingPosts } from "./meta/publishService";
import { generateContent } from "./ai/contentGenerator";
import { db } from "./db";
import { subscriptions, users, PLAN_MAP, TRIAL_DURATION_DAYS } from "../shared/models/auth";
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
  server.use(fileUpload({ limits: { fileSize: 50 * 1024 * 1024 } }));
  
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

  server.get("/api/social/insights", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const insights = await getAllSocialInsights(userId);
      res.json(insights);
    } catch (error) {
      console.error("Error fetching social insights:", error);
      res.status(500).json({ error: "Error al obtener métricas" });
    }
  });

  // Upload endpoint
  server.post("/api/upload", isAuthenticated, async (req: any, res) => {
    try {
      if (!req.files || !req.files.file) {
        return res.status(400).json({ error: "No file provided" });
      }

      const file = req.files.file as any;
      const userId = req.user.claims.sub;
      const timestamp = Date.now();
      const ext = file.name.split(".").pop();
      const filename = `uploads/${userId}/${timestamp}-${Math.random().toString(36).substring(7)}.${ext}`;

      // Save to temp storage for demo
      const url = `/uploads/${userId}/${timestamp}-${Math.random().toString(36).substring(7)}.${ext}`;

      res.json({
        success: true,
        url,
        filename: file.name,
        size: file.size,
        mimetype: file.mimetype,
      });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ error: "Upload failed" });
    }
  });

  server.post("/api/ai/generate-content", isAuthenticated, async (req: any, res) => {
    try {
      const { businessType, businessDescription, objective, tone, industry, contentType, includeHashtags, includeEmojis } = req.body;

      if (!contentType || !businessType || !businessDescription || !objective || !tone) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const content = await generateContent({
        businessType,
        businessDescription,
        objective,
        tone,
        industry,
        contentType,
        includeHashtags: includeHashtags !== false,
        includeEmojis: includeEmojis !== false,
      });

      res.json({ content });
    } catch (error) {
      console.error("Content generation error:", error);
      res.status(500).json({ error: "Failed to generate content" });
    }
  });

  // Posts endpoints
  server.get("/api/posts", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const posts = await getUserPosts(userId);
      res.json({ posts });
    } catch (error) {
      console.error("Error fetching posts:", error);
      res.status(500).json({ error: "Error al obtener posts" });
    }
  });

  server.post("/api/posts", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const { platform, content, mediaUrls, scheduledAt } = req.body;

      if (!platform || !content) {
        return res.status(400).json({ error: "Plataforma y contenido son requeridos" });
      }

      const post = await createPost(userId, {
        platform,
        content,
        mediaUrls,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
      });

      res.json({ post });
    } catch (error) {
      console.error("Error creating post:", error);
      res.status(500).json({ error: "Error al crear post" });
    }
  });

  server.put("/api/posts/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const { id } = req.params;
      const { content, mediaUrls, scheduledAt, status } = req.body;

      const post = await updatePost(id, userId, {
        content,
        mediaUrls,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        status,
      });

      if (!post) {
        return res.status(404).json({ error: "Post no encontrado" });
      }

      res.json({ post });
    } catch (error) {
      console.error("Error updating post:", error);
      res.status(500).json({ error: "Error al actualizar post" });
    }
  });

  server.delete("/api/posts/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      await deletePost(req.params.id, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting post:", error);
      res.status(500).json({ error: "Error al eliminar post" });
    }
  });

  server.post("/api/posts/:id/publish", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const result = await publishScheduledPost(req.params.id, userId);
      
      if (result.instagram?.error === "Post no encontrado" || result.facebook?.error === "Post no encontrado") {
        return res.status(404).json({ error: "Post no encontrado" });
      }
      
      res.json({ result });
    } catch (error) {
      console.error("Error publishing post:", error);
      res.status(500).json({ error: "Error al publicar" });
    }
  });

  server.get("/api/billing/subscription", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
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
        .from(subscriptions)
        .where(eq(subscriptions.userId, userId))
        .orderBy(desc(subscriptions.createdAt))
        .limit(1);

      const hasActiveSubscription = userSubscriptions.length > 0 && 
        userSubscriptions[0].status === "active";

      const trial = {
        startedAt: trialStartedAt,
        endsAt: trialEndDate,
        daysRemaining,
        isExpired: isTrialExpired,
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

  server.use((req, res) => {
    return handle(req, res);
  });

  server.listen(port, hostname, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
  });

  // Process scheduled posts every minute
  setInterval(async () => {
    try {
      await processPendingPosts();
    } catch (error) {
      console.error("Error processing scheduled posts:", error);
    }
  }, 60000);
}

main().catch((err) => {
  console.error("Error starting server:", err);
  process.exit(1);
});
