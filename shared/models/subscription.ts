import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgTable, text, timestamp, varchar, boolean } from "drizzle-orm/pg-core";
import { users } from "./auth";

/**
 * SaaS Subscriptions — Suscripciones de usuarios a planes SaaS
 * Almacena el plan actual, período de billing, y estado de la suscripción
 * Note: This model is for future use when migrating from WooCommerce-only tracking
 * Currently, the 'subscriptions' table is used by wooSubscriptions (WooCommerce)
 */
export const saasSubscriptions = pgTable("saas_subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  
  // Plan actual
  plan: varchar("plan", { length: 20 }).notNull().default("emprende"), // emprende, crece, domina
  
  // Estado de la suscripción
  status: varchar("status", { length: 20 }).notNull().default("active"), // active, cancelled, expired, past_due
  
  // Período de billing
  billingCycle: varchar("billing_cycle", { length: 20 }).notNull().default("monthly"), // monthly, annual
  currentPeriodStart: timestamp("current_period_start").notNull().defaultNow(),
  currentPeriodEnd: timestamp("current_period_end").notNull(),
  
  // WooCommerce integration
  wooSubscriptionId: varchar("woo_subscription_id"), // ID de suscripción en WooCommerce
  wooProductId: varchar("woo_product_id"), // ID de producto en WooCommerce
  
  // Usage tracking (se actualiza periódicamente)
  usage: jsonb("usage").$type<{
    posts_this_month?: number;
    ai_captions_this_month?: number;
    ai_images_this_month?: number;
    brands_count?: number;
    users_count?: number;
    social_accounts_count?: number;
    library_files_count?: number;
  }>(),
  
  // Metadata
  cancelledAt: timestamp("cancelled_at"),
  cancelReason: text("cancel_reason"),
  endedAt: timestamp("ended_at"),
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_subscriptions_user_id").on(table.userId),
  index("idx_subscriptions_plan").on(table.plan),
  index("idx_subscriptions_status").on(table.status),
  index("idx_subscriptions_period_end").on(table.currentPeriodEnd),
]);

/**
 * Plan Limits — Límites y features por plan
 * Seed data estático que define qué incluye cada plan
 */
export const planLimits = pgTable("plan_limits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  plan: varchar("plan", { length: 20 }).notNull().unique(), // emprende, crece, domina
  
  // Límites cuantitativos
  maxBrands: integer("max_brands"), // null = ilimitado
  maxUsers: integer("max_users"),
  maxSocialAccounts: integer("max_social_accounts"),
  maxPostsPerMonth: integer("max_posts_per_month"),
  maxScheduleDays: integer("max_schedule_days"),
  aiCaptionsPerMonth: integer("ai_captions_per_month"),
  aiImagesPerMonth: integer("ai_images_per_month"),
  libraryFiles: integer("library_files"),
  
  // Features booleanos (JSON para flexibilidad)
  features: jsonb("features").$type<{
    // Multi-tenancy
    multi_brand: boolean;
    multi_user: boolean;
    multi_account: boolean;
    
    // IA
    ai_captions: boolean;
    ai_images: boolean;
    ai_hashtags: boolean;
    ai_assistant: false | "basic" | "full";
    ai_image_analysis: boolean;
    
    // Content
    calendar_view: "weekly" | "monthly" | "quarterly";
    content_library: boolean;
    advanced_scheduling: boolean;
    
    // Analytics
    basic_reports: boolean;
    advanced_reports: boolean;
    comparative_reports: boolean;
    white_label_reports: boolean;
    benchmark: boolean;
    
    // Collaboration
    team_management: boolean;
    advanced_roles: boolean;
    audit_log: boolean;
    
    // Integrations
    api_access: boolean;
    webhooks: boolean;
    custom_integrations: boolean;
    
    // Support
    email_support: boolean;
    chat_support: boolean;
    slack_support: boolean;
    priority_support: boolean;
    dedicated_manager: boolean;
  }>(),
  
  // Pricing
  pricing: jsonb("pricing").$type<{
    monthly: number;
    annual: number;
    currency: string;
    trial_days: number;
    savings_annual: number;
    savings_percentage: number;
  }>(),
  
  // Metadata
  displayName: varchar("display_name", { length: 50 }),
  description: text("description"),
  tagline: varchar("tagline", { length: 100 }),
  badge: varchar("badge", { length: 50 }), // "MÁS POPULAR"
  recommended: boolean("recommended").default(false),
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_plan_limits_plan").on(table.plan),
]);

// Tipos TypeScript
export type Subscription = typeof saasSubscriptions.$inferSelect;
export type InsertSubscription = typeof saasSubscriptions.$inferInsert;

export type PlanLimit = typeof planLimits.$inferSelect;
export type InsertPlanLimit = typeof planLimits.$inferInsert;

// Tipos auxiliares
export type PlanName = "emprende" | "crece" | "domina";
export type SubscriptionStatus = "active" | "cancelled" | "expired" | "past_due";
export type BillingCycle = "monthly" | "annual";
