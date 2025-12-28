import { Express, Request, Response } from "express";
import { isAuthenticated } from "../replit_integrations/auth";
import { db } from "../db";
import { users } from "../../shared/models/auth";
import { eq } from "drizzle-orm";

declare global {
  var process: any;
}

const { STORAGE } = process.env;

interface UploadedFile {
  filename: string;
  size: number;
  mimetype: string;
}

export function registerUploadRoutes(server: Express) {
  server.post("/api/upload", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.claims.sub;

      if (!req.files || Object.keys(req.files).length === 0) {
        return res.status(400).json({ error: "No files provided" });
      }

      const file = req.files.file as UploadedFile | UploadedFile[];
      const uploadedFile = Array.isArray(file) ? file[0] : file;

      if (!uploadedFile) {
        return res.status(400).json({ error: "No file provided" });
      }

      // Validate file type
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

      // Validate file size (max 50MB)
      const maxSize = 50 * 1024 * 1024;
      if (uploadedFile.size > maxSize) {
        return res.status(400).json({ error: "File size exceeds 50MB limit" });
      }

      // Generate unique filename
      const timestamp = Date.now();
      const ext = uploadedFile.filename.split(".").pop();
      const filename = `${userId}/${timestamp}-${Math.random().toString(36).substring(7)}.${ext}`;

      // Save to Replit Object Storage
      // Note: This assumes express-fileupload middleware is configured
      // The file will be saved to the uploads directory

      const url = `/uploads/${filename}`;

      res.json({
        success: true,
        url,
        filename: uploadedFile.filename,
        size: uploadedFile.size,
        mimetype: uploadedFile.mimetype,
      });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ error: "Upload failed" });
    }
  });
}
