"use client";

import { useState } from "react";
import { Bell, Check, CheckCheck, Trash2, ExternalLink, X } from "lucide-react";
import { useNotifications, type Notification } from "@/hooks/use-notifications";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

interface NotificationCenterProps {
  onOpenChange?: (open: boolean) => void;
}

export function NotificationCenter({ onOpenChange }: NotificationCenterProps) {
  const {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
    archiveNotification,
  } = useNotifications();

  const [filter, setFilter] = useState<"all" | "unread">("all");

  const filteredNotifications = notifications.filter((n) => {
    if (filter === "unread") return !n.isRead;
    return true;
  });

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "marketing":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "performance":
        return "bg-green-100 text-green-800 border-green-200";
      case "system":
        return "bg-gray-100 text-gray-800 border-gray-200";
      case "reminder":
        return "bg-orange-100 text-orange-800 border-orange-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "marketing":
        return "📢";
      case "performance":
        return "📊";
      case "system":
        return "⚙️";
      case "reminder":
        return "⏰";
      default:
        return "🔔";
    }
  };

  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return "ahora mismo";
    if (diffInSeconds < 3600) return `hace ${Math.floor(diffInSeconds / 60)} min`;
    if (diffInSeconds < 86400) return `hace ${Math.floor(diffInSeconds / 3600)} h`;
    if (diffInSeconds < 604800) return `hace ${Math.floor(diffInSeconds / 86400)} d`;
    return date.toLocaleDateString("es-ES");
  };

  return (
    <div className="w-[400px]">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          <h3 className="font-semibold">Notificaciones</h3>
          {unreadCount > 0 && (
            <Badge variant="destructive" className="ml-1">
              {unreadCount}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1">
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={markAllAsRead}
              title="Marcar todas como leídas"
            >
              <CheckCheck className="h-4 w-4" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange?.(false)}
            title="Cerrar"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex border-b">
        <button
          className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
            filter === "all"
              ? "border-b-2 border-primary text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
          onClick={() => setFilter("all")}
        >
          Todas
        </button>
        <button
          className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
            filter === "unread"
              ? "border-b-2 border-primary text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
          onClick={() => setFilter("unread")}
        >
          No leídas ({unreadCount})
        </button>
      </div>

      {/* Notifications List */}
      <ScrollArea className="h-[500px]">
        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground">
            Cargando notificaciones...
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            {filter === "unread" ? "No hay notificaciones no leídas" : "No hay notificaciones"}
          </div>
        ) : (
          <div className="divide-y">
            {filteredNotifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onMarkAsRead={() => markAsRead(notification.id)}
                onArchive={() => archiveNotification(notification.id)}
                getTimeAgo={getTimeAgo}
                getCategoryColor={getCategoryColor}
                getCategoryIcon={getCategoryIcon}
              />
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}

interface NotificationItemProps {
  notification: Notification;
  onMarkAsRead: () => void;
  onArchive: () => void;
  getTimeAgo: (date: string) => string;
  getCategoryColor: (category: string) => string;
  getCategoryIcon: (category: string) => string;
}

function NotificationItem({
  notification,
  onMarkAsRead,
  onArchive,
  getTimeAgo,
  getCategoryColor,
  getCategoryIcon,
}: NotificationItemProps) {
  return (
    <div
      className={`p-4 hover:bg-muted/50 transition-colors ${
        !notification.isRead ? "bg-blue-50/50" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="text-xl">{getCategoryIcon(notification.category)}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h4
                  className={`font-medium text-sm ${
                    !notification.isRead ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {notification.title}
                </h4>
                {!notification.isRead && (
                  <span className="h-2 w-2 rounded-full bg-blue-500 flex-shrink-0" />
                )}
              </div>
              <p className="text-sm text-muted-foreground line-clamp-2">
                {notification.message}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <Badge
                  variant="outline"
                  className={`text-xs ${getCategoryColor(notification.category)}`}
                >
                  {notification.category}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {getTimeAgo(notification.createdAt)}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {!notification.isRead && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={onMarkAsRead}
                  title="Marcar como leída"
                >
                  <Check className="h-4 w-4" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={onArchive}
                title="Archivar"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
          {notification.actionUrl && notification.actionLabel && (
            <a
              href={notification.actionUrl}
              className="inline-flex items-center gap-1 mt-3 text-sm text-primary hover:underline"
            >
              {notification.actionLabel}
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
