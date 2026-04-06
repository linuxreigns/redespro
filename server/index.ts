import express from "express";
import next from "next";
import fileUpload from "express-fileupload";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import path from "path";
import "dotenv/config";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./auth/emailPasswordAuth";
import { registerObjectStorageRoutes } from "./integrations/object-storage/routes";
import { registerEmailVerificationRoutes } from "./email/verificationRoutes";
import { handleWooCommerceWebhook } from "./woocommerce/webhookHandler";
import { processPendingPosts } from "./meta/publishService";
import { refreshExpiringTokens } from "./meta/tokenRefreshService";
import { registerSocialRoutes } from "./routes/social";
import { registerPostsRoutes, registerMediaRoutes } from "./routes/posts";
import { registerAIRoutes } from "./routes/ai";
import { registerUploadRoutes } from "./routes/upload";
import { registerBillingRoutes } from "./routes/billing";
import { registerUtilityRoutes } from "./routes/utility";
import { registerHealthRoutes } from "./routes/health";
import { registerNotificationRoutes } from "./routes/notifications";
import { registerMediaLibraryRoutes } from "./routes/media-library";
import { registerSubscriptionRoutes } from "./routes/subscription";
import { registerWooCommerceWebhookRoutes } from "./routes/webhooks-woocommerce";
import { registerNetworkSetupRoutes } from "./routes/network-setup";
import { registerSocialConnectRoutes } from "./routes/social-connect";
import { registerProfileContextRoutes } from "./routes/profile-context";
// Agentes AaaS
import { registerStrategistRoutes } from "./routes/agents";
import { registerOnboardingMigrationRoutes } from "./routes/onboarding";
import { registerContentPlannerRoutes } from "./routes/content-planner";
import { registerPerformanceAnalystRoutes } from "./routes/performance";
import { registerOptimizerRoutes } from "./routes/optimizer";
import { registerAutomationRoutes } from "./routes/automation";

// Rate limiters
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: { error: "Demasiadas solicitudes, intenta de nuevo más tarde" },
  standardHeaders: true,
  legacyHeaders: false,
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // limit each IP to 10 AI requests per minute
  message: { error: "Límite de generación de contenido alcanzado, espera un momento" },
  standardHeaders: true,
  legacyHeaders: false,
});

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

  // WooCommerce webhook (needs raw body, so it's registered first)
  server.post("/api/webhooks/woocommerce",
    express.raw({ type: "application/json" }),
    handleWooCommerceWebhook
  );

  server.use(express.json({ limit: "10mb" }));
  server.use("/local-uploads", express.static(path.join(process.cwd(), "local-uploads")));
  server.use(cookieParser(process.env.SESSION_SECRET));

  // Debug temporal: traza todas las llamadas a posts para aislar problemas UI/backend
  server.use("/api/posts", (req, res, next) => {
    const startedAt = Date.now();
    console.log("[HTTP][posts][in]", {
      method: req.method,
      path: req.path,
      hasSession: Boolean((req as any).session),
      hasSessionUser: Boolean((req as any).session?.user),
      contentType: req.headers["content-type"],
    });
    res.on("finish", () => {
      console.log("[HTTP][posts][out]", {
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Date.now() - startedAt,
      });
    });
    next();
  });

  // Auth setup and routes
  await setupAuth(server);
  registerAuthRoutes(server);
  registerEmailVerificationRoutes(server);
  registerObjectStorageRoutes(server);

  // Register modular routes
  registerSocialRoutes(server);
  registerPostsRoutes(server);
  registerMediaRoutes(server);
  registerAIRoutes(server);
  registerUploadRoutes(server);
  registerBillingRoutes(server);
  registerUtilityRoutes(server);
  registerHealthRoutes(server);
  registerNotificationRoutes(server);
  registerMediaLibraryRoutes(server);
  registerSubscriptionRoutes(server);
  registerWooCommerceWebhookRoutes(server);
  registerNetworkSetupRoutes(server);
  registerSocialConnectRoutes(server);
  registerProfileContextRoutes(server);
  // Agentes AaaS
  registerStrategistRoutes(server);
  registerOnboardingMigrationRoutes(server);
  registerContentPlannerRoutes(server);
  registerPerformanceAnalystRoutes(server);
  registerOptimizerRoutes(server);
  registerAutomationRoutes(server);

  // Next.js handler for remaining routes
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

  // Refresh expiring Meta tokens every day (at midnight)
  setInterval(async () => {
    try {
      const result = await refreshExpiringTokens();
      if (result.refreshed > 0 || result.failed > 0) {
        console.log(`[Token Refresh] Daily refresh: ${result.refreshed} refreshed, ${result.failed} failed`);
      }
    } catch (error) {
      console.error("Error refreshing expiring tokens:", error);
    }
  }, 24 * 60 * 60 * 1000); // 24 hours
}

main().catch((err) => {
  console.error("Error starting server:", err);
  process.exit(1);
});
