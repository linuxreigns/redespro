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
  email: varchar("email").unique().notNull(),
  passwordHash: varchar("password_hash", { length: 255 }),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  wooCustomerId: integer("woo_customer_id"),
  emailVerifiedAt: timestamp("email_verified_at"),
  emailVerificationToken: varchar("email_verification_token", { length: 255 }),
  emailVerificationTokenExpires: timestamp("email_verification_token_expires"),
  passwordResetToken: varchar("password_reset_token", { length: 255 }),
  passwordResetTokenExpires: timestamp("password_reset_token_expires"),
  trialStartedAt: timestamp("trial_started_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const TRIAL_DURATION_DAYS = 30;

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

/**
 * WooCommerce Product ID to Plan mapping
 * Update these IDs to match your WooCommerce products
 */
export const PLAN_MAP = {
  // EMPRENDE Plan
  101: { plan: "emprende", interval: "monthly", name: "Plan Emprende", price: 25 },
  102: { plan: "emprende", interval: "annual", name: "Plan Emprende Anual", price: 250 },
  
  // CRECE Plan (MOST POPULAR)
  103: { plan: "crece", interval: "monthly", name: "Plan Crece", price: 50 },
  104: { plan: "crece", interval: "annual", name: "Plan Crece Anual", price: 500 },
  
  // DOMINA Plan
  105: { plan: "domina", interval: "monthly", name: "Plan Domina", price: 100 },
  106: { plan: "domina", interval: "annual", name: "Plan Domina Anual", price: 1000 },
} as const;

export type PlanType = "emprende" | "crece" | "domina";
export type IntervalType = "monthly" | "annual";
export type SubscriptionStatus = "active" | "pending" | "on_hold" | "cancelled" | "expired";

// WooCommerce Subscriptions table for WooCommerce integration
// Maps to existing 'subscriptions' table in database
export const wooSubscriptions = pgTable("subscriptions", {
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

export type WooSubscription = typeof wooSubscriptions.$inferSelect;
export type InsertWooSubscription = typeof wooSubscriptions.$inferInsert;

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

// Historical metrics for Instagram
export const instagramMetricsHistory = pgTable("instagram_metrics_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
  followers: integer("followers").default(0),
  followersChange: integer("followers_change").default(0),
  reach: integer("reach").default(0),
  impressions: integer("impressions").default(0),
  profileViews: integer("profile_views").default(0),
  websiteClicks: integer("website_clicks").default(0),
  engagementRate: integer("engagement_rate").default(0),
  totalLikes: integer("total_likes").default(0),
  totalComments: integer("total_comments").default(0),
  totalShares: integer("total_shares").default(0),
  totalSaved: integer("total_saved").default(0),
  storyImpressions: integer("story_impressions").default(0),
  storyReach: integer("story_reach").default(0),
  storyReplies: integer("story_replies").default(0),
}, (table) => [
  index("idx_ig_metrics_user_date").on(table.userId, table.recordedAt)
]);

export type InstagramMetricsHistory = typeof instagramMetricsHistory.$inferSelect;
export type InsertInstagramMetricsHistory = typeof instagramMetricsHistory.$inferInsert;

// Historical metrics for Facebook
export const facebookMetricsHistory = pgTable("facebook_metrics_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
  pageFollowers: integer("page_followers").default(0),
  pageLikes: integer("page_likes").default(0),
  pageImpressions: integer("page_impressions").default(0),
  postEngagements: integer("post_engagements").default(0),
  websiteClicks: integer("website_clicks").default(0),
  netFansGrowth: integer("net_fans_growth").default(0),
  videoViews: integer("video_views").default(0),
  phoneClicks: integer("phone_clicks").default(0),
  directionsClicks: integer("directions_clicks").default(0),
  ctaClicks: integer("cta_clicks").default(0),
}, (table) => [
  index("idx_fb_metrics_user_date").on(table.userId, table.recordedAt)
]);

export type FacebookMetricsHistory = typeof facebookMetricsHistory.$inferSelect;
export type InsertFacebookMetricsHistory = typeof facebookMetricsHistory.$inferInsert;

// Relaciones para users (definidas después de que todos los modelos estén importados)
// Ver shared/schema.ts para las relaciones completas
