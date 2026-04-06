import type { Express, Request, Response } from "express";
import { isAuthenticated, verifyCsrfToken, sanitizeText } from "../middleware/auth";
import { createPost, getUserPosts, updatePost, deletePost, publishScheduledPost } from "../meta/publishService";
import { db } from "../db";
import { userMedia } from "../../shared/models/auth";
import { eq, desc } from "drizzle-orm";
import { createPostSchema, updatePostSchema, saveMediaSchema } from "../../shared/api-schemas";
import { updateSubscriptionUsage } from "../middleware/subscription-limits";

export function registerPostsRoutes(app: Express) {
  // Get all posts
  app.get("/api/posts", isAuthenticated, async (req: Request, res: Response) => {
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

  // Create post
  app.post("/api/posts", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const parseResult = createPostSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          error: "Datos inválidos", 
          details: parseResult.error.errors.map(e => ({ field: e.path.join("."), message: e.message }))
        });
      }

      const { platform, content, mediaUrls, scheduledAt } = parseResult.data;

      const sanitizedContent = sanitizeText(content);

      const post = await createPost(userId, {
        platform,
        content: sanitizedContent,
        mediaUrls,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
      });

      console.log("[Posts][create]", {
        userId,
        postId: post.id,
        platform: post.platform,
        status: post.status,
        scheduledAt: post.scheduledAt,
        mediaCount: Array.isArray(post.mediaUrls) ? post.mediaUrls.length : 0,
      });

      // Update usage tracking
      await updateSubscriptionUsage(userId);

      res.json({ post });
    } catch (error) {
      console.error("Error creating post:", error);
      res.status(500).json({ error: "Error al crear post" });
    }
  });

  // Update post
  app.put("/api/posts/:id", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const { id } = req.params;
      const parseResult = updatePostSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          error: "Datos inválidos", 
          details: parseResult.error.errors.map(e => ({ field: e.path.join("."), message: e.message }))
        });
      }

      const { content, mediaUrls, scheduledAt, status } = parseResult.data;

      const sanitizedContent = content ? sanitizeText(content) : undefined;

      const safeStatus = status === "draft" || status === "scheduled" ? status : undefined;

      const post = await updatePost(id, userId, {
        content: sanitizedContent,
        mediaUrls,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        status: safeStatus,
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

  // Delete post
  app.delete("/api/posts/:id", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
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

  // Publish post
  app.post("/api/posts/:id/publish", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      console.log("[Posts][publish][start]", {
        userId,
        postId: req.params.id,
      });

      const result = await publishScheduledPost(req.params.id, userId);

      if (result.instagram?.error === "Post no encontrado" || result.facebook?.error === "Post no encontrado") {
        return res.status(404).json({ error: "Post no encontrado" });
      }

      console.log("[Posts][publish][result]", {
        userId,
        postId: req.params.id,
        instagram: result.instagram,
        facebook: result.facebook,
      });

      res.json({ result });
    } catch (error) {
      console.error("Error publishing post:", error);
      res.status(500).json({ error: "Error al publicar" });
    }
  });
}

export function registerMediaRoutes(app: Express) {
  // Get all media
  app.get("/api/media", isAuthenticated, async (req: Request, res: Response) => {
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

  // Save media
  app.post("/api/media", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const parseResult = saveMediaSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          error: "Datos inválidos", 
          details: parseResult.error.errors.map(e => ({ field: e.path.join("."), message: e.message }))
        });
      }

      const { url, name, type, size } = parseResult.data;

      const [media] = await db.insert(userMedia)
        .values({ userId, url, name, type, size })
        .returning();

      // Update usage tracking
      await updateSubscriptionUsage(userId);

      res.json({ media });
    } catch (error) {
      console.error("Error saving media:", error);
      res.status(500).json({ error: "Error al guardar medio" });
    }
  });

  // Delete media
  app.delete("/api/media/:id", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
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
}
