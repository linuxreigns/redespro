import type { Express, Request, Response } from "express";
import { isAuthenticated, verifyCsrfToken } from "../middleware/auth";
import rateLimit from "express-rate-limit";
import { mediaLibraryService } from "../services/mediaLibraryService";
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
  windowMs: 60 * 1000, // 1 minute
  max: 20, // limit uploads per minute
  message: { error: "Demasiadas subidas, intenta de nuevo más tarde" },
  standardHeaders: true,
  legacyHeaders: false,
});

export function registerUploadRoutes(app: Express) {
  app.post("/api/upload", uploadLimiter, verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      if (!req.files || !req.files.file) {
        return res.status(400).json({ error: "No file provided" });
      }

      const file = req.files.file as any;
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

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
      let url: string;
      if (!bucketId) {
        const userDir = path.join(process.cwd(), "local-uploads", userId);
        await mkdir(userDir, { recursive: true });
        const diskPath = path.join(userDir, safeFilename);
        await writeFile(diskPath, file.data);
        url = `/local-uploads/${userId}/${safeFilename}`;
        console.warn("[Upload] DEFAULT_OBJECT_STORAGE_BUCKET_ID not set, using local file fallback");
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

      // Also register in unified content library so uploads are visible in /biblioteca.
      try {
        const collectionId = typeof req.body?.collectionId === "string" ? req.body.collectionId : undefined;
        const collectionName = typeof req.body?.collectionName === "string" ? req.body.collectionName : undefined;
        const tags = typeof req.body?.tags === "string"
          ? req.body.tags.split(",").map((t: string) => t.trim()).filter(Boolean)
          : undefined;

        await mediaLibraryService.addMedia({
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
      } catch (libraryError) {
        console.error("[Upload] Saved object but failed to register in media library:", libraryError);
      }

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
}
