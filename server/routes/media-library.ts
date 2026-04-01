import type { Express, Request, Response } from "express";
import { isAuthenticated, verifyCsrfToken } from "../middleware/auth";
import { mediaLibraryService } from "../services/mediaLibraryService";

export function registerMediaLibraryRoutes(app: Express) {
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
        isFavorite: isFavorite === "true",
        isArchived: isArchived === "true",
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
