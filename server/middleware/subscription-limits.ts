import type { Request, Response, NextFunction } from "express";
import { db } from "../db";
import { users, wooSubscriptions } from "../../shared/models/auth";
import { eq, sql } from "drizzle-orm";
import { wooCommerceService } from "../services/woocommerceService";
import { PLAN_CONFIGS, type PlanName, type PlanConfig } from "../../lib/plan-config";

/**
 * Map of actions to limit keys
 */
const ACTION_TO_LIMIT_MAP: Record<string, keyof PlanConfig['limits']> = {
  'create_post': 'maxPostsPerMonth',
  'generate_ai_caption': 'aiCaptionsPerMonth',
  'generate_ai_image': 'aiImagesPerMonth',
  'upload_media': 'libraryFiles',
  'connect_social_account': 'maxSocialAccounts',
  'create_brand': 'maxBrands',
  'invite_user': 'maxUsers',
  'schedule_post': 'maxScheduleDays',
};

/**
 * Get current usage for a user
 */
async function getUserUsage(userId: string) {
  const { startOfMonth } = await import("date-fns");
  const { scheduledPosts, userMedia, socialConnections } = await import("../../shared/models/auth");
  const { and, gte, count } = await import("drizzle-orm");

  const now = new Date();
  const monthStart = startOfMonth(now);

  // Count posts this month
  const postsCount = await db
    .select({ count: count() })
    .from(scheduledPosts)
    .where(
      and(
        eq(scheduledPosts.userId, userId),
        gte(scheduledPosts.createdAt, monthStart)
      )
    );

  // Count media files
  const mediaCount = await db
    .select({ count: count() })
    .from(userMedia)
    .where(
      and(
        eq(userMedia.userId, userId),
        gte(userMedia.createdAt, monthStart)
      )
    );

  // Count social accounts
  const socialCount = await db
    .select({ count: count() })
    .from(socialConnections)
    .where(eq(socialConnections.userId, userId));

  // Get AI usage from posts metadata (captions and images generated)
  const postsWithAI = await db
    .select({ metadata: scheduledPosts.metadata })
    .from(scheduledPosts)
    .where(
      and(
        eq(scheduledPosts.userId, userId),
        gte(scheduledPosts.createdAt, monthStart)
      )
    );

  let aiCaptionsCount = 0;
  let aiImagesCount = 0;

  for (const post of postsWithAI) {
    if (post.metadata && typeof post.metadata === "object") {
      const meta = post.metadata as Record<string, unknown>;
      if (meta.aiGenerated && typeof meta.aiGenerated === "object") {
        const ai = meta.aiGenerated as Record<string, unknown>;
        if (ai.caption) aiCaptionsCount++;
        if (ai.image) aiImagesCount++;
      }
    }
  }

  return {
    postsThisMonth: postsCount[0]?.count || 0,
    aiCaptionsThisMonth: aiCaptionsCount,
    aiImagesThisMonth: aiImagesCount,
    brandsCount: 1,
    usersCount: 1,
    socialAccountsCount: socialCount[0]?.count || 0,
    libraryFilesCount: mediaCount[0]?.count || 0,
  };
}

/**
 * Update subscription usage in database
 */
export async function updateSubscriptionUsage(userId: string) {
  try {
    const usage = await getUserUsage(userId);

    // Find user's subscription in local DB
    const [user] = await db
      .select({ email: users.email })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user?.email) return;

    // Update usage in wooSubscriptions table if record exists
    const [existingSub] = await db
      .select({ id: wooSubscriptions.id })
      .from(wooSubscriptions)
      .where(eq(wooSubscriptions.userId, userId))
      .limit(1);

    if (existingSub) {
      await db
        .update(wooSubscriptions)
        .set({
          metadata: sql`COALESCE(${wooSubscriptions.metadata}, '{}'::jsonb) || ${JSON.stringify({ usage: { month: new Date().toISOString().slice(0, 7), ...usage } })}::jsonb`,
          updatedAt: new Date(),
        })
        .where(eq(wooSubscriptions.id, existingSub.id));
    }

    console.log(`[Usage Tracking] User ${userId}:`, usage);
  } catch (error) {
    console.error("Error updating subscription usage:", error);
    // Fail silently - usage tracking is not critical
  }
}

/**
 * Get user's plan name
 */
async function getUserPlan(userId: string): Promise<PlanName> {
  const [user] = await db
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user?.email) {
    return "emprende";
  }

  try {
    const subscription = await wooCommerceService.getSubscriptionByUserEmail(user.email);
    return (subscription?.plan as PlanName) || "emprende";
  } catch {
    return "emprende";
  }
}

/**
 * Validate subscription limit middleware
 * 
 * Usage:
 * app.post("/api/posts", isAuthenticated, validateSubscriptionLimit('create_post'), async (req, res) => {
 *   // ...
 * });
 */
export async function validateSubscriptionLimit(
  action: string
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const limitKey = ACTION_TO_LIMIT_MAP[action];
      if (!limitKey) {
        // Action not mapped, allow by default
        return next();
      }

      // Get user's plan
      const planName = await getUserPlan(userId);
      const planConfig = PLAN_CONFIGS[planName];

      // Get the limit for this action
      const limit = planConfig.limits[limitKey];

      // If limit is null, it's unlimited
      if (limit === null) {
        return next();
      }

      // Get current usage
      const usage = await getUserUsage(userId);

      // Map usage keys
      const usageKeyMap: Record<string, 'postsThisMonth' | 'aiCaptionsThisMonth' | 'aiImagesThisMonth' | 'brandsCount' | 'usersCount' | 'socialAccountsCount' | 'libraryFilesCount'> = {
        maxPostsPerMonth: 'postsThisMonth',
        aiCaptionsPerMonth: 'aiCaptionsThisMonth',
        aiImagesPerMonth: 'aiImagesThisMonth',
        maxBrands: 'brandsCount',
        maxUsers: 'usersCount',
        maxSocialAccounts: 'socialAccountsCount',
        libraryFiles: 'libraryFilesCount',
      };

      const usageKeyValue = usageKeyMap[limitKey];
      const currentUsage = usage[usageKeyValue] || 0;

      // Check if limit is reached
      if (currentUsage >= limit) {
        const nextPlan = planName === 'emprende' ? 'crece' : planName === 'crece' ? 'domina' : null;

        return res.status(403).json({
          error: 'LIMIT_REACHED',
          message: `Límite de ${limit} alcanzado para este mes`,
          limit: {
            key: limitKey,
            current: currentUsage,
            max: limit,
          },
          plan: {
            current: planName,
            next: nextPlan,
          },
          upgrade_url: '/billing/upgrade',
        });
      }

      next();
    } catch (error) {
      console.error("Error validating subscription limit:", error);
      // Allow request on error (fail open)
      next();
    }
  };
}

/**
 * Check if feature is enabled for user's plan
 */
export async function checkFeatureAccess(
  feature: keyof PlanConfig['features']
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const planName = await getUserPlan(userId);
      const planConfig = PLAN_CONFIGS[planName];

      const featureValue = planConfig.features[feature];

      // Check feature availability (handles boolean and level-based features)
      // Features can be: boolean, or strings like 'basic' | 'full' for tiered features
      const isAvailable = featureValue !== false && featureValue !== null && featureValue !== undefined;

      if (!isAvailable) {
        return res.status(403).json({
          error: 'FEATURE_NOT_AVAILABLE',
          message: `Esta función no está disponible en tu plan ${planName.toUpperCase()}`,
          upgrade_url: '/billing/upgrade',
        });
      }

      next();
    } catch (error) {
      console.error("Error checking feature access:", error);
      // Allow request on error (fail open)
      next();
    }
  };
}

/**
 * Get next plan in the hierarchy
 */
export function getNextPlan(currentPlan: PlanName): PlanName | null {
  const planOrder: PlanName[] = ['emprende', 'crece', 'domina'];
  const currentIndex = planOrder.indexOf(currentPlan);

  if (currentIndex === -1 || currentIndex >= planOrder.length - 1) {
    return null;
  }

  return planOrder[currentIndex + 1];
}
