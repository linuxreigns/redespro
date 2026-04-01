"use client";

import { useState, useEffect, useCallback } from "react";
import { csrfFetch } from "./use-csrf";
import { toast } from "sonner";

export interface Notification {
  id: string;
  userId: string;
  type: string;
  category: string;
  title: string;
  message: string;
  actionUrl?: string | null;
  actionLabel?: string | null;
  metadata?: Record<string, any> | null;
  isRead: boolean;
  isArchived: boolean;
  sentViaEmail: boolean;
  sentViaPush: boolean;
  createdAt: string;
  readAt?: string | null;
  archivedAt?: string | null;
}

export interface NotificationPreferences {
  emailEnabled: boolean;
  pushEnabled: boolean;
  marketingPostsPublished: boolean;
  marketingCampaigns: boolean;
  marketingTips: boolean;
  performanceReports: boolean;
  performanceAlerts: boolean;
  performanceMilestones: boolean;
  systemUpdates: boolean;
  systemSecurity: boolean;
  systemBilling: boolean;
  reminderPostScheduled: boolean;
  reminderStrategyReview: boolean;
  reminderIncompleteSetup: boolean;
  digestFrequency: string;
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications");
      if (!res.ok) throw new Error("Failed to fetch notifications");
      const data = await res.json();
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch preferences
  const fetchPreferences = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications/preferences");
      if (!res.ok) throw new Error("Failed to fetch preferences");
      const data = await res.json();
      setPreferences(data.preferences);
    } catch (error) {
      console.error("Error fetching preferences:", error);
    }
  }, []);

  // Mark as read
  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      await csrfFetch(`/api/notifications/${notificationId}/read`, {
        method: "POST",
      });
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notificationId ? { ...n, isRead: true, readAt: new Date().toISOString() } : n
        )
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Error marking notification as read:", error);
      toast.error("Error al marcar notificación como leída");
    }
  }, []);

  // Mark all as read
  const markAllAsRead = useCallback(async () => {
    try {
      await csrfFetch("/api/notifications/read-all", {
        method: "POST",
      });
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true, readAt: new Date().toISOString() }))
      );
      setUnreadCount(0);
      toast.success("Todas las notificaciones marcadas como leídas");
    } catch (error) {
      console.error("Error marking all as read:", error);
      toast.error("Error al marcar todas como leídas");
    }
  }, []);

  // Archive notification
  const archiveNotification = useCallback(async (notificationId: string) => {
    try {
      await csrfFetch(`/api/notifications/${notificationId}/archive`, {
        method: "POST",
      });
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
      toast.success("Notificación archivada");
    } catch (error) {
      console.error("Error archiving notification:", error);
      toast.error("Error al archivar notificación");
    }
  }, []);

  // Update preferences
  const updatePreferences = useCallback(async (newPrefs: Partial<NotificationPreferences>) => {
    try {
      await csrfFetch("/api/notifications/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPrefs),
      });
      setPreferences((prev) => (prev ? { ...prev, ...newPrefs } : null));
      toast.success("Preferencias actualizadas");
    } catch (error) {
      console.error("Error updating preferences:", error);
      toast.error("Error al actualizar preferencias");
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchNotifications();
    fetchPreferences();
  }, [fetchNotifications, fetchPreferences]);

  // Poll for new notifications every 30 seconds
  useEffect(() => {
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  return {
    notifications,
    unreadCount,
    isLoading,
    preferences,
    isSyncing,
    markAsRead,
    markAllAsRead,
    archiveNotification,
    updatePreferences,
    refresh: fetchNotifications,
  };
}
