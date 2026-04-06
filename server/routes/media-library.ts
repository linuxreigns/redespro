import type { Express, Request, Response } from "express";
import { isAuthenticated, verifyCsrfToken } from "../middleware/auth";
import { mediaLibraryService } from "../services/mediaLibraryService";
import rateLimit from "express-rate-limit";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "video/mp4",
  "video/quicktime",
];

const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "gif", "webp", "mp4", "mov"];

const uploadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: "Demasiadas subidas, intenta de nuevo más tarde" },
  standardHeaders: true,
  legacyHeaders: false,
});

export function registerMediaLibraryRoutes(app: Express) {
  // ==================== UPLOAD MEDIA ====================
  app.post("/api/media-library/upload", uploadLimiter, verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      if (!req.files || !req.files.file) {
        return res.status(400).json({ error: "No file provided" });
      }

      const file = req.files.file as any;
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const ext = file.name.split(".").pop()?.toLowerCase();
      if (!ext || !ALLOWED_EXTENSIONS.includes(ext)) {
        return res.status(400).json({
          error: `Tipo de archivo no permitido. Usa: ${ALLOWED_EXTENSIONS.join(", ")}`,
        });
      }

      if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
        return res.status(400).json({
          error: "Tipo MIME no permitido. Usa imágenes (JPEG, PNG, GIF, WebP) o videos (MP4, MOV)",
        });
      }

      const { fileTypeFromBuffer } = await import("file-type");
      const detectedType = await fileTypeFromBuffer(file.data);
      if (detectedType && !ALLOWED_MIME_TYPES.includes(detectedType.mime)) {
        return res.status(400).json({
          error: `Contenido del archivo no permitido. El archivo parece ser ${detectedType.mime}`,
        });
      }

      const maxSize = 50 * 1024 * 1024;
      if (file.size > maxSize) {
        return res.status(400).json({ error: "El archivo excede el límite de 50MB" });
      }

      const timestamp = Date.now();
      const safeFilename = `${timestamp}-${Math.random().toString(36).substring(7)}.${ext}`;
      const objectName = `uploads/${userId}/${safeFilename}`;

      const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
      let url: string;
      if (!bucketId) {
        const userDir = path.join(process.cwd(), "local-uploads", userId);
        await mkdir(userDir, { recursive: true });
        const diskPath = path.join(userDir, safeFilename);
        await writeFile(diskPath, file.data);
        url = `/local-uploads/${userId}/${safeFilename}`;
        console.warn("[Media Library] DEFAULT_OBJECT_STORAGE_BUCKET_ID not set, using local file fallback");
      } else {
        const { objectStorageClient } = await import("../integrations/object-storage/objectStorage");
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

        url = `/objects/${objectName}`;
      }
      const collectionId = typeof req.body?.collectionId === "string" ? req.body.collectionId : undefined;
      const collectionName = typeof req.body?.collectionName === "string" ? req.body.collectionName : undefined;
      const tags = typeof req.body?.tags === "string"
        ? req.body.tags.split(",").map((t: string) => t.trim()).filter(Boolean)
        : undefined;

      const media = await mediaLibraryService.addMedia({
        userId,
        fileName: safeFilename,
        originalName: file.name,
        fileUrl: url,
        fileType: file.mimetype,
        fileSize: file.size,
        mimeType: file.mimetype,
        collectionId,
        collectionName,
        tags,
        source: "upload",
      });

      return res.json({
        success: true,
        media,
        url,
        filename: file.name,
        size: file.size,
        mimetype: file.mimetype,
      });
    } catch (error) {
      console.error("Error uploading to media library:", error);
      return res.status(500).json({ error: "Error al subir archivo a biblioteca" });
    }
  });

  // ==================== GET MEDIA FILES ====================
  app.get("/api/media-library", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const {
        fileType,
        collectionId,
        tags,
        isFavorite,
        isArchived,
        searchQuery,
        sortBy,
        sortOrder,
      } = req.query;

      const filters = {
        fileType: fileType as any,
        collectionId: collectionId as string,
        tags: tags ? (tags as string).split(",") : undefined,
        isFavorite: typeof isFavorite === "string"
          ? isFavorite === "true"
          : undefined,
        isArchived: typeof isArchived === "string"
          ? isArchived === "true"
          : undefined,
        searchQuery: searchQuery as string,
        sortBy: sortBy as any,
        sortOrder: sortOrder as "asc" | "desc",
      };

      const files = await mediaLibraryService.getMediaFiles(userId, filters);
      res.json({ files, total: files.length });
    } catch (error) {
      console.error("Error getting media files:", error);
      res.status(500).json({ error: "Error al obtener archivos" });
    }
  });

  // ==================== GET MEDIA STATS ====================
  app.get("/api/media-library/stats", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const stats = await mediaLibraryService.getMediaStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error getting media stats:", error);
      res.status(500).json({ error: "Error al obtener estadísticas" });
    }
  });

  // ==================== GET COLLECTIONS ====================
  app.get("/api/media-library/collections", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const collections = await mediaLibraryService.getCollections(userId);
      res.json({ collections });
    } catch (error) {
      console.error("Error getting collections:", error);
      res.status(500).json({ error: "Error al obtener colecciones" });
    }
  });

  // ==================== CREATE COLLECTION ====================
  app.post("/api/media-library/collections", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { name, description, color } = req.body;
      if (!name) {
        return res.status(400).json({ error: "Nombre requerido" });
      }

      const collection = await mediaLibraryService.createCollection(userId, name, description, color);
      res.json({ success: true, collection });
    } catch (error) {
      console.error("Error creating collection:", error);
      res.status(500).json({ error: "Error al crear colección" });
    }
  });

  // ==================== UPDATE MEDIA ====================
  app.put("/api/media-library/:id", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { id } = req.params;
      const { collectionId, collectionName, tags, isFavorite, isArchived } = req.body;

      const updated = await mediaLibraryService.updateMedia(id, userId, {
        collectionId,
        collectionName,
        tags,
        isFavorite,
        isArchived,
      });

      if (!updated) {
        return res.status(404).json({ error: "Archivo no encontrado" });
      }

      res.json({ success: true, media: updated });
    } catch (error) {
      console.error("Error updating media:", error);
      res.status(500).json({ error: "Error al actualizar archivo" });
    }
  });

  // ==================== DELETE MEDIA ====================
  app.delete("/api/media-library/:id", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { id } = req.params;
      await mediaLibraryService.deleteMedia(id, userId);
      res.json({ success: true, message: "Archivo archivado" });
    } catch (error) {
      console.error("Error deleting media:", error);
      res.status(500).json({ error: "Error al archivar archivo" });
    }
  });

  // ==================== DELETE COLLECTION ====================
  app.delete("/api/media-library/collections/:id", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { id } = req.params;
      await mediaLibraryService.deleteCollection(id, userId);
      res.json({ success: true, message: "Colección eliminada" });
    } catch (error) {
      console.error("Error deleting collection:", error);
      res.status(500).json({ error: "Error al eliminar colección" });
    }
  });
}
