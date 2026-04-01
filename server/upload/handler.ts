import { Express, Request, Response } from "express";
import { isAuthenticated } from "../auth/emailPasswordAuth";
import { objectStorageClient } from "../replit_integrations/object_storage/objectStorage";

interface UploadedFile {
  name: string;
  data: Buffer;
  size: number;
  mimetype: string;
  mv: (path: string) => Promise<void>;
}

export function registerUploadRoutes(server: Express) {
  server.post("/api/upload", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.id;

      if (!req.files || Object.keys(req.files).length === 0) {
        return res.status(400).json({ error: "No files provided" });
      }

      const file = req.files.file as UploadedFile | UploadedFile[];
      const uploadedFile = Array.isArray(file) ? file[0] : file;

      if (!uploadedFile) {
        return res.status(400).json({ error: "No file provided" });
      }

      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp",
        "video/mp4",
        "video/quicktime",
      ];

      if (!allowedTypes.includes(uploadedFile.mimetype)) {
        return res.status(400).json({ error: "File type not allowed" });
      }

      const maxSize = 50 * 1024 * 1024;
      if (uploadedFile.size > maxSize) {
        return res.status(400).json({ error: "File size exceeds 50MB limit" });
      }

      const timestamp = Date.now();
      const originalName = uploadedFile.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      const ext = originalName.split(".").pop();
      const objectName = `uploads/${userId}/${timestamp}-${originalName}`;

      const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
      let url: string;

      if (bucketId) {
        const bucket = objectStorageClient.bucket(bucketId);
        const gcsFile = bucket.file(objectName);

        await gcsFile.save(uploadedFile.data, {
          contentType: uploadedFile.mimetype,
          metadata: {
            originalName: uploadedFile.name,
            uploadedBy: userId,
            uploadedAt: new Date().toISOString(),
          },
        });

        url = `/objects/${objectName}`;
      } else {
        // Fallback: return file as base64 data URL
        // This is temporary and should only be used when object storage is not configured
        const base64 = uploadedFile.data.toString('base64');
        url = `data:${uploadedFile.mimetype};base64,${base64}`;
        console.log("[Upload] Object storage not configured, returning base64 data URL");
      }

      res.json({
        success: true,
        url,
        filename: uploadedFile.name,
        size: uploadedFile.size,
        mimetype: uploadedFile.mimetype,
      });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ error: "Upload failed" });
    }
  });
}
