import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgTable, text, timestamp, varchar, boolean } from "drizzle-orm/pg-core";
import { users } from "./auth";

/**
 * User Notifications — Notificaciones de usuarios
 * Almacena notificaciones in-app y preferencias de notificación
 */
export const userNotifications = pgTable("user_notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  
  // Tipo de notificación
  type: varchar("type", { length: 50 }).notNull(), // post_published, strategy_ready, weekly_report, etc.
  category: varchar("category", { length: 30 }).notNull(), // system, marketing, performance, reminder
  
  // Contenido de la notificación
  title: varchar("title", { length: 200 }).notNull(),
  message: text("message").notNull(),
  actionUrl: varchar("action_url"), // URL opcional para acción
  actionLabel: varchar("action_label"), // Texto del botón de acción
  
  // Metadata adicional (datos específicos del evento)
  metadata: jsonb("metadata").$type<Record<string, any>>(),
  
  // Estado de la notificación
  isRead: boolean("is_read").default(false),
  isArchived: boolean("is_archived").default(false),
  
  // Canales de envío
  sentViaEmail: boolean("sent_via_email").default(false),
  sentViaPush: boolean("sent_via_push").default(false),
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow(),
  readAt: timestamp("read_at"),
  archivedAt: timestamp("archived_at"),
}, (table) => [
  index("idx_user_notifications_user_id").on(table.userId),
  index("idx_user_notifications_type").on(table.type),
  index("idx_user_notifications_category").on(table.category),
  index("idx_user_notifications_is_read").on(table.isRead),
  index("idx_user_notifications_created_at").on(table.createdAt),
]);

/**
 * Notification Preferences — Preferencias de notificación por usuario
 */
export const notificationPreferences = pgTable("notification_preferences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  
  // Preferencias por canal
  emailEnabled: boolean("email_enabled").default(true),
  pushEnabled: boolean("push_enabled").default(true),
  
  // Preferencias por tipo de notificación
  // Marketing notifications
  marketingPostsPublished: boolean("marketing_posts_published").default(true),
  marketingCampaigns: boolean("marketing_campaigns").default(true),
  marketingTips: boolean("marketing_tips").default(true),
  
  // Performance notifications
  performanceReports: boolean("performance_reports").default(true),
  performanceAlerts: boolean("performance_alerts").default(true),
  performanceMilestones: boolean("performance_milestones").default(true),
  
  // System notifications
  systemUpdates: boolean("system_updates").default(true),
  systemSecurity: boolean("system_security").default(true),
  systemBilling: boolean("system_billing").default(true),
  
  // Reminder notifications
  reminderPostScheduled: boolean("reminder_post_scheduled").default(true),
  reminderStrategyReview: boolean("reminder_strategy_review").default(true),
  reminderIncompleteSetup: boolean("reminder_incomplete_setup").default(true),
  
  // Frecuencia de resumen
  digestFrequency: varchar("digest_frequency", { length: 20 }).default("weekly"), // daily, weekly, monthly, never
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_notification_preferences_user_id").on(table.userId),
]);

// Tipos TypeScript
export type UserNotification = typeof userNotifications.$inferSelect;
export type InsertUserNotification = typeof userNotifications.$inferInsert;

export type NotificationPreference = typeof notificationPreferences.$inferSelect;
export type InsertNotificationPreference = typeof notificationPreferences.$inferInsert;

// Tipos para categorías y tipos de notificaciones
export type NotificationCategory = "system" | "marketing" | "performance" | "reminder";

export type NotificationType = 
  // Marketing
  | "post_published"
  | "post_failed"
  | "campaign_started"
  | "campaign_ended"
  | "content_idea_ready"
  | "strategy_generated"
  
  // Performance
  | "weekly_report_ready"
  | "monthly_report_ready"
  | "milestone_reached"
  | "performance_alert"
  | "optimization_ready"
  
  // System
  | "welcome"
  | "onboarding_complete"
  | "subscription_renewed"
  | "subscription_expiring"
  | "feature_announcement"
  | "security_alert"
  
  // Reminder
  | "post_scheduled_reminder"
  | "strategy_review_reminder"
  | "incomplete_setup_reminder"
  | "connect_social_reminder";
