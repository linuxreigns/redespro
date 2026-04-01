import { relations } from "drizzle-orm";
import { users, wooSubscriptions, socialConnections, scheduledPosts, userMedia, instagramMetricsHistory, facebookMetricsHistory } from "./models/auth";
import { businessProfiles } from "./models/business-profile";
import { contentStrategies } from "./models/content-strategy";
import { agentLearnings } from "./models/agent-learnings";
// import { planLimits, subscriptions } from "./models/subscription";
// import { usageTracking, usageSnapshots } from "./models/usage-tracking";

/**
 * Relaciones Drizzle - Archivo central para evitar imports circulares
 * Nota: Relaciones de subscription/usage se agregarán después de fixear el error
 */

// User relaciones
export const usersRelations = relations(users, ({ many }) => ({
  businessProfiles: many(businessProfiles),
  contentStrategies: many(contentStrategies),
  agentLearnings: many(agentLearnings),
  wooSubscriptions: many(wooSubscriptions),
  socialConnections: many(socialConnections),
  scheduledPosts: many(scheduledPosts),
  userMedia: many(userMedia),
  instagramMetrics: many(instagramMetricsHistory),
  facebookMetrics: many(facebookMetricsHistory),
  // usageTracking: many(usageTracking),
  // usageSnapshots: many(usageSnapshots),
}));

// Business Profile relaciones
export const businessProfilesRelations = relations(businessProfiles, ({ one, many }) => ({
  user: one(users, {
    fields: [businessProfiles.userId],
    references: [users.id],
  }),
  strategies: many(contentStrategies),
}));

// Content Strategy relaciones
export const contentStrategiesRelations = relations(contentStrategies, ({ one, many }) => ({
  user: one(users, {
    fields: [contentStrategies.userId],
    references: [users.id],
  }),
  businessProfile: one(businessProfiles, {
    fields: [contentStrategies.businessProfileId],
    references: [businessProfiles.id],
  }),
  learnings: many(agentLearnings),
}));

// Agent Learning relaciones
export const agentLearningsRelations = relations(agentLearnings, ({ one }) => ({
  user: one(users, {
    fields: [agentLearnings.userId],
    references: [users.id],
  }),
  post: one(scheduledPosts, {
    fields: [agentLearnings.postId],
    references: [scheduledPosts.id],
  }),
  strategy: one(contentStrategies, {
    fields: [agentLearnings.strategyId],
    references: [contentStrategies.id],
  }),
}));

// WooCommerce Subscription relaciones
export const wooSubscriptionsRelations = relations(wooSubscriptions, ({ one }) => ({
  user: one(users, {
    fields: [wooSubscriptions.userId],
    references: [users.id],
  }),
}));

// Subscription relaciones y usage tracking se agregarán después de fixear el error
// export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({...}));
// export const planLimitsRelations = relations(planLimits, () => ({}));
// export const usageTrackingRelations = relations(usageTracking, ({ one }) => ({...}));
// export const usageSnapshotsRelations = relations(usageSnapshots, ({ one }) => ({...}));
