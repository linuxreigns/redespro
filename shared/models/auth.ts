import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)]
);

// User storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  wooCustomerId: integer("woo_customer_id"),
  trialStartedAt: timestamp("trial_started_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const TRIAL_DURATION_DAYS = 30;

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// WooCommerce subscription plans
export const PLAN_MAP = {
  3387: { plan: "starter", interval: "monthly", name: "Plan Starter", price: 49 },
  3389: { plan: "pro", interval: "monthly", name: "Plan Pro", price: 99 },
  3390: { plan: "starter", interval: "annual", name: "Plan Starter Anual", price: 490 },
  3391: { plan: "pro", interval: "annual", name: "Plan Pro Anual", price: 990 },
} as const;

export type PlanType = "starter" | "pro";
export type IntervalType = "monthly" | "annual";
export type SubscriptionStatus = "active" | "pending" | "on_hold" | "cancelled" | "expired";

// Subscriptions table for WooCommerce integration
export const subscriptions = pgTable("subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  wooSubscriptionId: integer("woo_subscription_id"),
  wooOrderId: integer("woo_order_id"),
  wooCustomerId: integer("woo_customer_id"),
  plan: varchar("plan", { length: 20 }).notNull().$type<PlanType>(),
  interval: varchar("interval", { length: 20 }).notNull().$type<IntervalType>(),
  status: varchar("status", { length: 20 }).notNull().$type<SubscriptionStatus>().default("pending"),
  priceAmount: integer("price_amount"),
  currency: varchar("currency", { length: 3 }).default("USD"),
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  cancelAt: timestamp("cancel_at"),
  canceledAt: timestamp("canceled_at"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type Subscription = typeof subscriptions.$inferSelect;
export type InsertSubscription = typeof subscriptions.$inferInsert;

// Webhook events ledger for idempotency
export const webhookEvents = pgTable("webhook_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventId: varchar("event_id").notNull().unique(),
  eventType: varchar("event_type", { length: 100 }).notNull(),
  payloadHash: varchar("payload_hash", { length: 64 }),
  processedAt: timestamp("processed_at").defaultNow(),
});

export type WebhookEvent = typeof webhookEvents.$inferSelect;

// Social media connections table
export const socialConnections = pgTable("social_connections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  platform: varchar("platform", { length: 20 }).notNull().$type<"instagram" | "facebook">(),
  platformUserId: varchar("platform_user_id").notNull(),
  platformUsername: varchar("platform_username"),
  accessToken: varchar("access_token", { length: 1000 }).notNull(),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshToken: varchar("refresh_token", { length: 1000 }),
  pageId: varchar("page_id"),
  pageName: varchar("page_name"),
  pageAccessToken: varchar("page_access_token", { length: 1000 }),
  permissions: jsonb("permissions"),
  metadata: jsonb("metadata"),
  connectedAt: timestamp("connected_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type SocialConnection = typeof socialConnections.$inferSelect;
export type InsertSocialConnection = typeof socialConnections.$inferInsert;

// Scheduled posts table
export type PostStatus = "draft" | "scheduled" | "publishing" | "published" | "failed";
export type PostPlatform = "instagram" | "facebook" | "both";

export const scheduledPosts = pgTable("scheduled_posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  platform: varchar("platform", { length: 20 }).notNull().$type<PostPlatform>(),
  content: varchar("content", { length: 2200 }).notNull(),
  mediaUrls: jsonb("media_urls").$type<string[]>(),
  scheduledAt: timestamp("scheduled_at"),
  publishedAt: timestamp("published_at"),
  status: varchar("status", { length: 20 }).notNull().$type<PostStatus>().default("draft"),
  instagramPostId: varchar("instagram_post_id"),
  facebookPostId: varchar("facebook_post_id"),
  errorMessage: varchar("error_message", { length: 500 }),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type ScheduledPost = typeof scheduledPosts.$inferSelect;
export type InsertScheduledPost = typeof scheduledPosts.$inferInsert;

// User media library table
export const userMedia = pgTable("user_media", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  url: varchar("url", { length: 500 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  type: varchar("type", { length: 100 }).notNull(),
  size: integer("size"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type UserMedia = typeof userMedia.$inferSelect;
export type InsertUserMedia = typeof userMedia.$inferInsert;
