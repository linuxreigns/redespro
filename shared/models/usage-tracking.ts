import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { users } from "./auth";
import { saasSubscriptions } from "./subscription";

/**
 * Usage Tracking — Tracking detallado de uso por usuario
 * Almacena cada acción que consume límite para validación en tiempo real
 */
export const usageTracking = pgTable("usage_tracking", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  
  // Acción realizada
  action: varchar("action", { length: 50 }).notNull(), // create_post, generate_caption, generate_image, etc.
  
  // Key de límite asociado
  limitKey: varchar("limit_key", { length: 50 }).notNull(), // max_posts_per_month, ai_captions_per_month, etc.
  
  // Metadata de la acción (opcional, para análisis)
  metadata: jsonb("metadata").$type<{
    postId?: string;
    captionLength?: number;
    imageSize?: string;
    platform?: string;
    [key: string]: string | number | boolean | null | undefined;
  }>(),
  
  // Timestamp
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_usage_user_id").on(table.userId),
  index("idx_usage_action").on(table.action),
  index("idx_usage_limit_key").on(table.limitKey),
  index("idx_usage_user_period").on(table.userId, table.createdAt),
  index("idx_usage_created_at").on(table.createdAt),
]);

/**
 * Usage Snapshots — Snapshot mensual de uso para reporting
 * Se genera al final de cada período de billing
 */
export const usageSnapshots = pgTable("usage_snapshots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  subscriptionId: varchar("subscription_id").references(() => saasSubscriptions.id, { onDelete: "cascade" }),
  
  // Período del snapshot
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  
  // Usage totals del período
  usage: jsonb("usage").$type<{
    posts_created: number;
    ai_captions_generated: number;
    ai_images_generated: number;
    brands_added: number;
    users_added: number;
    social_accounts_connected: number;
    files_uploaded: number;
  }>(),
  
  // Límites del plan en ese período
  limits: jsonb("limits").$type<{
    max_brands: number | null;
    max_users: number | null;
    max_social_accounts: number | null;
    max_posts_per_month: number | null;
    max_schedule_days: number | null;
    ai_captions_per_month: number | null;
    ai_images_per_month: number | null;
    library_files: number | null;
  }>(),
  
  // Plan en ese período
  plan: varchar("plan", { length: 20 }).notNull(),
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_usage_snapshots_user_id").on(table.userId),
  index("idx_usage_snapshots_subscription_id").on(table.subscriptionId),
  index("idx_usage_snapshots_period").on(table.periodStart, table.periodEnd),
]);

// Tipos TypeScript
export type UsageTracking = typeof usageTracking.$inferSelect;
export type InsertUsageTracking = typeof usageTracking.$inferInsert;

export type UsageSnapshot = typeof usageSnapshots.$inferSelect;
export type InsertUsageSnapshot = typeof usageSnapshots.$inferInsert;

// Tipos auxiliares
export type UsageAction = 
  | "create_post"
  | "generate_caption"
  | "generate_image"
  | "schedule_post"
  | "add_brand"
  | "add_user"
  | "connect_account"
  | "upload_file";

export type UsageLimitKey =
  | "max_posts_per_month"
  | "ai_captions_per_month"
  | "ai_images_per_month"
  | "max_schedule_days"
  | "max_brands"
  | "max_users"
  | "max_social_accounts"
  | "library_files";
