import type { Express, Request, Response } from "express";
import { isAuthenticated, verifyCsrfToken } from "../middleware/auth";
import { notificationService } from "../services/notificationService";
import type { NotificationCategory } from "../../shared/models/notifications";

export function registerNotificationRoutes(app: Express) {
  // ==================== GET NOTIFICATIONS ====================
  app.get("/api/notifications", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { limit, unreadOnly, category } = req.query;
      
      const notifications = await notificationService.getUserNotifications(userId, {
        limit: limit ? parseInt(limit as string, 10) : 50,
        unreadOnly: unreadOnly === "true",
        category: category as NotificationCategory | undefined,
      });

      const unreadCount = notifications.filter(n => !n.isRead).length;

      res.json({
        notifications,
        unreadCount,
        total: notifications.length,
      });
    } catch (error) {
      console.error("Error getting notifications:", error);
      res.status(500).json({ error: "Error al obtener notificaciones" });
    }
  });

  // ==================== GET UNREAD COUNT ====================
  app.get("/api/notifications/unread-count", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const notifications = await notificationService.getUserNotifications(userId, {
        unreadOnly: true,
        limit: 100,
      });

      res.json({ count: notifications.length });
    } catch (error) {
      console.error("Error getting unread count:", error);
      res.status(500).json({ error: "Error al obtener contador" });
    }
  });

  // ==================== MARK AS READ ====================
  app.post("/api/notifications/:id/read", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { id } = req.params;

      await notificationService.markAsRead(id, userId);

      res.json({ success: true, message: "Notificación marcada como leída" });
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ error: "Error al marcar como leída" });
    }
  });

  // ==================== MARK ALL AS READ ====================
  app.post("/api/notifications/read-all", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      await notificationService.markAllAsRead(userId);

      res.json({ success: true, message: "Todas las notificaciones marcadas como leídas" });
    } catch (error) {
      console.error("Error marking all as read:", error);
      res.status(500).json({ error: "Error al marcar todas como leídas" });
    }
  });

  // ==================== ARCHIVE NOTIFICATION ====================
  app.post("/api/notifications/:id/archive", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const { id } = req.params;

      await notificationService.archiveNotification(id, userId);

      res.json({ success: true, message: "Notificación archivada" });
    } catch (error) {
      console.error("Error archiving notification:", error);
      res.status(500).json({ error: "Error al archivar notificación" });
    }
  });

  // ==================== GET PREFERENCES ====================
  app.get("/api/notifications/preferences", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const preferences = await notificationService.getPreferences(userId);

      res.json({ preferences: preferences || getDefaultPreferences() });
    } catch (error) {
      console.error("Error getting preferences:", error);
      res.status(500).json({ error: "Error al obtener preferencias" });
    }
  });

  // ==================== UPDATE PREFERENCES ====================
  app.put("/api/notifications/preferences", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const {
        emailEnabled,
        pushEnabled,
        marketingPostsPublished,
        marketingCampaigns,
        marketingTips,
        performanceReports,
        performanceAlerts,
        performanceMilestones,
        systemUpdates,
        systemSecurity,
        systemBilling,
        reminderPostScheduled,
        reminderStrategyReview,
        reminderIncompleteSetup,
        digestFrequency,
      } = req.body;

      await notificationService.updatePreferences(userId, {
        emailEnabled,
        pushEnabled,
        marketingPostsPublished,
        marketingCampaigns,
        marketingTips,
        performanceReports,
        performanceAlerts,
        performanceMilestones,
        systemUpdates,
        systemSecurity,
        systemBilling,
        reminderPostScheduled,
        reminderStrategyReview,
        reminderIncompleteSetup,
        digestFrequency,
      });

      res.json({ success: true, message: "Preferencias actualizadas" });
    } catch (error) {
      console.error("Error updating preferences:", error);
      res.status(500).json({ error: "Error al actualizar preferencias" });
    }
  });
}

function getDefaultPreferences() {
  return {
    emailEnabled: true,
    pushEnabled: true,
    marketingPostsPublished: true,
    marketingCampaigns: true,
    marketingTips: true,
    performanceReports: true,
    performanceAlerts: true,
    performanceMilestones: true,
    systemUpdates: true,
    systemSecurity: true,
    systemBilling: true,
    reminderPostScheduled: true,
    reminderStrategyReview: true,
    reminderIncompleteSetup: true,
    digestFrequency: "weekly",
  };
}
