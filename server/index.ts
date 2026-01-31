import express from "express";
import next from "next";
import fileUpload from "express-fileupload";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import crypto from "crypto";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { registerObjectStorageRoutes } from "./replit_integrations/object_storage/routes";
import { handleWooCommerceWebhook } from "./woocommerce/webhookHandler";
import { getMetaAuthUrl, handleMetaCallback, getSocialConnections, disconnectSocial } from "./meta/oauthHandler";
import { getAllSocialInsights } from "./meta/insightsService";
import { createPost, getUserPosts, updatePost, deletePost, publishScheduledPost, processPendingPosts } from "./meta/publishService";
import { generateContent } from "./ai/contentGenerator";
import { analyzeInsights } from "./ai/insightAnalyzer";
import { generateAndStoreImage } from "./ai/imageGenerator";
import { saveCurrentMetrics, getHistoricalMetrics, getLatestMetricsDate } from "./metrics/historyService";
import { db } from "./db";
import { subscriptions, users, PLAN_MAP, TRIAL_DURATION_DAYS, userMedia } from "../shared/models/auth";
import { eq, desc } from "drizzle-orm";

// Allowed MIME types for uploads
const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png", 
  "image/gif",
  "image/webp",
  "video/mp4",
  "video/quicktime",
];

const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "gif", "webp", "mp4", "mov"];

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

const uploadLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20, // limit uploads per minute
  message: { error: "Demasiadas subidas, intenta de nuevo más tarde" },
  standardHeaders: true,
  legacyHeaders: false,
});

// Double Submit Cookie CSRF protection with origin validation
function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

function validateOrigin(req: any): boolean {
  const origin = req.headers.origin;
  const referer = req.headers.referer;
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  
  if (!origin && !referer) {
    return true;
  }
  
  const allowedHost = host?.split(":")[0];
  
  if (origin) {
    try {
      const originUrl = new URL(origin);
      if (originUrl.hostname !== allowedHost && !originUrl.hostname.endsWith(".replit.dev")) {
        return false;
      }
    } catch {
      return false;
    }
  }
  
  if (referer && !origin) {
    try {
      const refererUrl = new URL(referer);
      if (refererUrl.hostname !== allowedHost && !refererUrl.hostname.endsWith(".replit.dev")) {
        return false;
      }
    } catch {
      return false;
    }
  }
  
  return true;
}

function verifyCsrfToken(req: any, res: any, next: any) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }
  
  if (!validateOrigin(req)) {
    return res.status(403).json({ error: "Origen no permitido" });
  }
  
  const cookieToken = req.cookies?.csrfToken;
  const headerToken = req.headers["x-csrf-token"];
  
  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({ error: "Token CSRF inválido" });
  }
  
  next();
}

// Sanitize text to prevent XSS
function sanitizeText(text: string): string {
  if (!text) return "";
  return text
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/\//g, "&#x2F;");
}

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
  server.use(cookieParser());

  await setupAuth(server);
  registerAuthRoutes(server);
  registerObjectStorageRoutes(server);

  server.get("/api/auth/instagram/connect", authLimiter, isAuthenticated, getMetaAuthUrl);
  server.get("/api/auth/facebook/connect", authLimiter, isAuthenticated, getMetaAuthUrl);
  server.get("/api/auth/instagram/callback", authLimiter, isAuthenticated, handleMetaCallback);
  server.get("/api/auth/facebook/callback", authLimiter, isAuthenticated, handleMetaCallback);
  server.get("/api/social/connections", isAuthenticated, getSocialConnections);
  server.delete("/api/social/instagram/disconnect", verifyCsrfToken, isAuthenticated, disconnectSocial);
  server.delete("/api/social/facebook/disconnect", verifyCsrfToken, isAuthenticated, disconnectSocial);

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

  server.get("/api/social/debug", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { db } = await import("./db");
      const { socialConnections } = await import("../shared/models/auth");
      const { eq } = await import("drizzle-orm");

      const connections = await db.select({
        id: socialConnections.id,
        platform: socialConnections.platform,
        pageId: socialConnections.pageId,
        pageName: socialConnections.pageName,
        platformUserId: socialConnections.platformUserId,
        platformUsername: socialConnections.platformUsername,
        connectedAt: socialConnections.connectedAt,
        expiresAt: socialConnections.accessTokenExpiresAt,
      }).from(socialConnections).where(eq(socialConnections.userId, userId));

      const now = new Date();
      const result = connections.map(c => ({
        ...c,
        isExpired: c.expiresAt ? now > c.expiresAt : false,
        hasPageId: !!c.pageId,
      }));

      const insights = await getAllSocialInsights(userId);

      res.json({
        userId,
        connectionCount: connections.length,
        connections: result,
        insightsStatus: {
          instagramOk: !!insights.instagram,
          facebookOk: !!insights.facebook,
          instagramError: insights.instagramError,
          facebookError: insights.facebookError,
        }
      });
    } catch (error: any) {
      console.error("Debug endpoint error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  server.get("/api/social/history", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const days = parseInt(req.query.days as string) || 30;
      const history = await getHistoricalMetrics(userId, Math.min(days, 90));
      res.json(history);
    } catch (error) {
      console.error("Error fetching historical metrics:", error);
      res.status(500).json({ error: "Error al obtener histórico" });
    }
  });

  server.post("/api/social/snapshot", verifyCsrfToken, isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const lastDate = await getLatestMetricsDate(userId);
      const now = new Date();
      
      if (lastDate) {
        const hoursSinceLastSnapshot = (now.getTime() - lastDate.getTime()) / (1000 * 60 * 60);
        if (hoursSinceLastSnapshot < 12) {
          return res.json({ 
            saved: false, 
            message: "Ya existe un registro reciente. Espera al menos 12 horas entre capturas." 
          });
        }
      }

      const result = await saveCurrentMetrics(userId);
      res.json({ 
        saved: true, 
        instagram: result.instagram, 
        facebook: result.facebook 
      });
    } catch (error) {
      console.error("Error saving metrics snapshot:", error);
      res.status(500).json({ error: "Error al guardar métricas" });
    }
  });

  // CSRF token endpoint - sets HttpOnly cookie and returns token for header
  server.get("/api/csrf-token", isAuthenticated, (req: any, res) => {
    const token = generateCsrfToken();
    res.cookie("csrfToken", token, {
      httpOnly: true,
      secure: !dev,
      sameSite: "strict",
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    });
    res.json({ csrfToken: token });
  });

  // Upload endpoint with rate limiting and file validation
  server.post("/api/upload", uploadLimiter, verifyCsrfToken, isAuthenticated, async (req: any, res) => {
    try {
      if (!req.files || !req.files.file) {
        return res.status(400).json({ error: "No file provided" });
      }

      const file = req.files.file as any;
      const userId = req.user.claims.sub;
      
      // Validate file extension
      const ext = file.name.split(".").pop()?.toLowerCase();
      if (!ext || !ALLOWED_EXTENSIONS.includes(ext)) {
        return res.status(400).json({ 
          error: `Tipo de archivo no permitido. Usa: ${ALLOWED_EXTENSIONS.join(", ")}` 
        });
      }
      
      // Validate MIME type from client
      if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
        return res.status(400).json({ 
          error: `Tipo MIME no permitido. Usa imágenes (JPEG, PNG, GIF, WebP) o videos (MP4, MOV)` 
        });
      }
      
      // Server-side MIME validation using file content (magic bytes)
      const { fileTypeFromBuffer } = await import("file-type");
      const detectedType = await fileTypeFromBuffer(file.data);
      
      if (detectedType) {
        const detectedMime = detectedType.mime;
        if (!ALLOWED_MIME_TYPES.includes(detectedMime)) {
          return res.status(400).json({ 
            error: `Contenido del archivo no permitido. El archivo parece ser ${detectedMime}` 
          });
        }
        
        // Verify extension matches detected type
        const expectedExts: Record<string, string[]> = {
          "image/jpeg": ["jpg", "jpeg"],
          "image/png": ["png"],
          "image/gif": ["gif"],
          "image/webp": ["webp"],
          "video/mp4": ["mp4"],
          "video/quicktime": ["mov"],
        };
        
        const validExts = expectedExts[detectedMime] || [];
        if (validExts.length > 0 && !validExts.includes(ext)) {
          return res.status(400).json({ 
            error: `La extensión .${ext} no coincide con el contenido del archivo (${detectedMime})` 
          });
        }
      }
      
      // Validate file size
      const maxSize = 50 * 1024 * 1024; // 50MB
      if (file.size > maxSize) {
        return res.status(400).json({ error: "El archivo excede el límite de 50MB" });
      }
      
      const timestamp = Date.now();
      const safeFilename = `${timestamp}-${Math.random().toString(36).substring(7)}.${ext}`;
      const objectName = `uploads/${userId}/${safeFilename}`;
      
      // Save file to Object Storage
      const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
      if (!bucketId) {
        console.error("DEFAULT_OBJECT_STORAGE_BUCKET_ID not set");
        return res.status(500).json({ error: "Storage not configured" });
      }
      
      const { objectStorageClient } = await import("./replit_integrations/object_storage/objectStorage");
      const bucket = objectStorageClient.bucket(bucketId);
      const gcsFile = bucket.file(objectName);
      
      await gcsFile.save(file.data, {
        contentType: file.mimetype,
        metadata: {
          originalName: file.name,
          uploadedBy: userId,
          uploadedAt: new Date().toISOString(),
        },
      });
      
      const url = `/objects/${objectName}`;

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

  server.post("/api/ai/generate-content", aiLimiter, verifyCsrfToken, isAuthenticated, async (req: any, res) => {
    try {
      const { businessType, businessDescription, objective, tone, industry, contentType, includeHashtags, includeEmojis, fileNames } = req.body;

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
        fileNames: Array.isArray(fileNames) ? fileNames : undefined,
      });

      res.json({ content });
    } catch (error) {
      console.error("Content generation error:", error);
      res.status(500).json({ error: "Failed to generate content" });
    }
  });

  server.post("/api/ai/analyze-insights", aiLimiter, verifyCsrfToken, isAuthenticated, async (req: any, res) => {
    try {
      if (!process.env.OPENAI_API_KEY) {
        return res.status(503).json({ 
          error: "El servicio de análisis IA no está configurado. Contacta al administrador." 
        });
      }

      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const { instagram, facebook, businessType, businessDescription, goals, city } = req.body;

      if (!instagram && !facebook) {
        return res.status(400).json({ error: "Se requieren métricas de al menos una red social" });
      }

      const analysis = await analyzeInsights({
        instagram,
        facebook,
        businessType,
        businessDescription,
        goals,
        city,
      });

      res.json(analysis);
    } catch (error) {
      console.error("Insight analysis error:", error);
      const message = error instanceof Error ? error.message : "Error al analizar métricas";
      res.status(500).json({ error: message });
    }
  });

  server.post("/api/ai/generate-image", aiLimiter, verifyCsrfToken, isAuthenticated, async (req: any, res) => {
    console.log("[AI Image] Request received:", JSON.stringify(req.body));
    try {
      if (!process.env.OPENAI_API_KEY) {
        console.log("[AI Image] ERROR: OPENAI_API_KEY not configured");
        return res.status(503).json({ 
          error: "El servicio de generación de imágenes no está configurado." 
        });
      }

      const userId = req.user?.claims?.sub;
      console.log("[AI Image] User ID:", userId);
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const { businessType, businessDescription, postContent, style, size } = req.body;
      console.log("[AI Image] Business type:", businessType, "Description length:", businessDescription?.length);

      if (!businessType || !businessDescription) {
        console.log("[AI Image] ERROR: Missing business info");
        return res.status(400).json({ error: "Se requiere tipo y descripción del negocio" });
      }

      console.log("[AI Image] Starting DALL-E generation...");
      const image = await generateAndStoreImage({
        businessType,
        businessDescription,
        postContent,
        style: style || "professional",
        size: size || "1024x1024",
      }, userId);

      console.log("[AI Image] Generation successful, URL:", image.url, "Preview:", image.previewUrl);
      res.json({ 
        success: true,
        image: {
          url: image.url,
          previewUrl: image.previewUrl,
          revisedPrompt: image.revisedPrompt,
        }
      });
    } catch (error) {
      console.error("[AI Image] Generation error:", error);
      const message = error instanceof Error ? error.message : "Error al generar imagen";
      res.status(500).json({ error: message });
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

  server.post("/api/posts", verifyCsrfToken, isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const { platform, content, mediaUrls, scheduledAt } = req.body;

      if (!platform || !content) {
        return res.status(400).json({ error: "Plataforma y contenido son requeridos" });
      }

      // Sanitize content to prevent XSS when displaying
      const sanitizedContent = sanitizeText(content);

      const post = await createPost(userId, {
        platform,
        content: sanitizedContent,
        mediaUrls,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
      });

      res.json({ post });
    } catch (error) {
      console.error("Error creating post:", error);
      res.status(500).json({ error: "Error al crear post" });
    }
  });

  server.put("/api/posts/:id", verifyCsrfToken, isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const { id } = req.params;
      const { content, mediaUrls, scheduledAt, status } = req.body;

      // Sanitize content if provided
      const sanitizedContent = content ? sanitizeText(content) : undefined;

      const post = await updatePost(id, userId, {
        content: sanitizedContent,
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

  server.delete("/api/posts/:id", verifyCsrfToken, isAuthenticated, async (req: any, res) => {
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

  server.post("/api/posts/:id/publish", verifyCsrfToken, isAuthenticated, async (req: any, res) => {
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

  server.get("/api/media", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const media = await db.select()
        .from(userMedia)
        .where(eq(userMedia.userId, userId))
        .orderBy(desc(userMedia.createdAt));

      res.json({ media });
    } catch (error) {
      console.error("Error fetching media:", error);
      res.status(500).json({ error: "Error al obtener medios" });
    }
  });

  server.post("/api/media", verifyCsrfToken, isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const { url, name, type, size } = req.body;
      if (!url || !name || !type) {
        return res.status(400).json({ error: "Faltan campos requeridos" });
      }

      const [media] = await db.insert(userMedia)
        .values({ userId, url, name, type, size })
        .returning();

      res.json({ media });
    } catch (error) {
      console.error("Error saving media:", error);
      res.status(500).json({ error: "Error al guardar medio" });
    }
  });

  server.delete("/api/media/:id", verifyCsrfToken, isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const mediaId = req.params.id;
      
      const existing = await db.select()
        .from(userMedia)
        .where(eq(userMedia.id, mediaId))
        .limit(1);
      
      if (existing.length === 0 || existing[0].userId !== userId) {
        return res.status(404).json({ error: "Medio no encontrado" });
      }

      await db.delete(userMedia).where(eq(userMedia.id, mediaId));
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting media:", error);
      res.status(500).json({ error: "Error al eliminar medio" });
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
