import type { Express, Request, Response } from "express";
import { and, count, eq, gte } from "drizzle-orm";
import { startOfMonth } from "date-fns";
import { isAuthenticated, verifyCsrfToken } from "../middleware/auth";
import { contentPlannerAgent } from "../agents/content-planner/ContentPlannerAgent";
import { createPost } from "../meta/publishService";
import { db } from "../db";
import { scheduledPosts, socialConnections, users } from "../../shared/models/auth";
import { strategyMemory } from "../memory";
import { PLAN_CONFIGS, type PlanName } from "../../lib/plan-config";
import { wooCommerceService } from "../services/woocommerceService";
import { buildProfileContextText, getActiveProfileContext } from "../utils/profile-context";

type PostPlatform = "instagram" | "facebook" | "both";

function getUserId(req: Request): string | null {
  return (req as any).user?.claims?.sub || (req as any).session?.user?.id || null;
}

async function getUserPlan(userId: string): Promise<PlanName> {
  const [user] = await db
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user?.email) return "emprende";

  try {
    const subscription = await wooCommerceService.getSubscriptionByUserEmail(user.email);
    return (subscription?.plan as PlanName) || "emprende";
  } catch {
    return "emprende";
  }
}

async function getPostsThisMonth(userId: string): Promise<number> {
  const monthStart = startOfMonth(new Date());
  const rows = await db
    .select({ total: count() })
    .from(scheduledPosts)
    .where(and(eq(scheduledPosts.userId, userId), gte(scheduledPosts.createdAt, monthStart)));

  return rows[0]?.total || 0;
}

async function getAvailablePlatforms(userId: string): Promise<{
  hasInstagram: boolean;
  hasFacebook: boolean;
  facebookPageId: string | null;
  instagramPageId: string | null;
}> {
  const connections = await db
    .select({ platform: socialConnections.platform, pageId: socialConnections.pageId })
    .from(socialConnections)
    .where(eq(socialConnections.userId, userId));

  const facebookConn = connections.find((c) => c.platform === "facebook");
  const instagramConn = connections.find((c) => c.platform === "instagram");

  const hasInstagram = !!instagramConn?.pageId;
  const hasFacebook = !!facebookConn?.pageId;

  return {
    hasInstagram,
    hasFacebook,
    facebookPageId: facebookConn?.pageId || null,
    instagramPageId: instagramConn?.pageId || null,
  };
}

function choosePostPlatform(
  requestedPlatform: PostPlatform | undefined,
  available: { hasInstagram: boolean; hasFacebook: boolean }
): PostPlatform {
  if (requestedPlatform === "instagram" && available.hasInstagram) return "instagram";
  if (requestedPlatform === "facebook" && available.hasFacebook) return "facebook";
  if (requestedPlatform === "both" && available.hasInstagram && available.hasFacebook) return "both";

  if (available.hasInstagram && available.hasFacebook) return "both";
  if (available.hasInstagram) return "instagram";
  if (available.hasFacebook) return "facebook";

  throw new Error("No hay cuentas sociales conectadas para automatización");
}

function planDefaultPostsPerRun(plan: PlanName): number {
  if (plan === "domina") return 10;
  if (plan === "crece") return 6;
  return 3;
}

function nextDateForDayHour(dayOfWeek: string, hour: number, maxDaysAhead: number): Date | null {
  const dayMap: Record<string, number> = {
    domingo: 0,
    lunes: 1,
    martes: 2,
    miércoles: 3,
    jueves: 4,
    viernes: 5,
    sábado: 6,
  };

  const targetDay = dayMap[dayOfWeek.toLowerCase()];
  if (targetDay === undefined) return null;

  const now = new Date();
  for (let i = 0; i <= maxDaysAhead; i++) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + i);
    candidate.setHours(hour, 0, 0, 0);
    if (candidate.getDay() === targetDay && candidate > now) {
      return candidate;
    }
  }
  return null;
}

export function registerAutomationRoutes(app: Express) {
  app.get("/api/agents/automation/status", isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const plan = await getUserPlan(userId);
      const planConfig = PLAN_CONFIGS[plan];
      const postsThisMonth = await getPostsThisMonth(userId);
      const maxPosts = planConfig.limits.maxPostsPerMonth;
      const remainingPosts = maxPosts === null ? null : Math.max(0, maxPosts - postsThisMonth);
      const strategy = await strategyMemory.getActiveStrategy(userId);
      const activeProfile = await getActiveProfileContext(userId);
      const available = await getAvailablePlatforms(userId);

      res.json({
        success: true,
        plan,
        limits: planConfig.limits,
        usage: {
          postsThisMonth,
          remainingPosts,
        },
        defaults: {
          postsPerRun: planDefaultPostsPerRun(plan),
          maxScheduleDays: planConfig.limits.maxScheduleDays || 7,
          mode: "viral",
        },
        readiness: {
          hasActiveStrategy: !!strategy,
          hasConnectedAccounts: available.hasInstagram || available.hasFacebook,
          activeProfile: activeProfile
            ? { platform: activeProfile.platform, pageId: activeProfile.pageId, pageName: activeProfile.pageName }
            : null,
        },
      });
    } catch (error) {
      console.error("[Automation] Status error:", error);
      res.status(500).json({ error: "Error al obtener estado de automatización" });
    }
  });

  app.post("/api/agents/automation/run", verifyCsrfToken, isAuthenticated, async (req: Request, res: Response) => {
    try {
      const userId = getUserId(req);
      if (!userId) return res.status(401).json({ error: "No autenticado" });

      const {
        requestedCount,
        platform,
        autoSchedule = true,
      }: {
        requestedCount?: number;
        platform?: PostPlatform;
        autoSchedule?: boolean;
      } = req.body || {};

      const strategy = await strategyMemory.getActiveStrategy(userId);
      if (!strategy) {
        return res.status(400).json({
          error: "Estrategia requerida",
          message: "Primero genera una estrategia de contenido para activar la automatización.",
        });
      }

      const plan = await getUserPlan(userId);
      const planConfig = PLAN_CONFIGS[plan];
      const maxPosts = planConfig.limits.maxPostsPerMonth;
      const postsThisMonth = await getPostsThisMonth(userId);
      const remainingPosts = maxPosts === null ? Number.MAX_SAFE_INTEGER : Math.max(0, maxPosts - postsThisMonth);

      if (remainingPosts <= 0) {
        return res.status(403).json({
          error: "LIMIT_REACHED",
          message: "Ya alcanzaste el límite mensual de publicaciones de tu plan.",
          plan,
          limit: maxPosts,
          used: postsThisMonth,
        });
      }

      const activeProfileContext = await getActiveProfileContext(userId);
      const availablePlatforms = await getAvailablePlatforms(userId);
      const activePageId = activeProfileContext?.pageId || availablePlatforms.facebookPageId || availablePlatforms.instagramPageId;
      const instagramAligned =
        !!availablePlatforms.instagramPageId &&
        !!activePageId &&
        availablePlatforms.instagramPageId === activePageId;
      const facebookAligned =
        !!availablePlatforms.facebookPageId &&
        !!activePageId &&
        availablePlatforms.facebookPageId === activePageId;

      const scopedAvailable = {
        hasInstagram: instagramAligned,
        hasFacebook: facebookAligned,
      };

      if (!scopedAvailable.hasInstagram && !scopedAvailable.hasFacebook) {
        return res.status(400).json({
          error: "Perfiles desalineados",
          message:
            "Tus conexiones no apuntan al mismo perfil activo. Alinea Facebook e Instagram a la misma página en /conectar-redes.",
        });
      }

      const chosenPlatform = choosePostPlatform(platform, scopedAvailable);
      const profileContextText = buildProfileContextText(activeProfileContext);

      const defaultCount = planDefaultPostsPerRun(plan);
      const safeRequested = typeof requestedCount === "number" ? Math.max(1, Math.min(requestedCount, 20)) : defaultCount;
      const finalCount = Math.min(safeRequested, remainingPosts);

      const generated = await contentPlannerAgent.generateContentPlan({
        userId,
        count: finalCount,
        mode: "viral",
        profileContext: profileContextText || undefined,
      });

      const maxScheduleDays = planConfig.limits.maxScheduleDays || 7;
      const createdPosts = [];
      const skipped = [];

      for (const idea of generated.ideas) {
        const scheduledAt = autoSchedule
          ? nextDateForDayHour(idea.suggestedDay, idea.suggestedHour, maxScheduleDays)
          : null;

        if (autoSchedule && !scheduledAt) {
          skipped.push({
            ideaId: idea.id,
            title: idea.title,
            reason: "No se encontró slot dentro de la ventana de programación del plan",
          });
          continue;
        }

        const post = await createPost(userId, {
          platform: chosenPlatform,
          content: idea.caption,
          scheduledAt: scheduledAt || undefined,
        });

        await db
          .update(scheduledPosts)
          .set({
            metadata: {
              aiGenerated: {
                caption: true,
                automation: true,
                mode: "viral",
              },
              source: "agent:automation",
              idea: {
                id: idea.id,
                title: idea.title,
                pillarId: idea.pillarId,
                pillarName: idea.pillarName,
                contentType: idea.contentType,
                hashtags: idea.hashtags,
                suggestedDay: idea.suggestedDay,
                suggestedHour: idea.suggestedHour,
                visualIdea: idea.visualIdea,
                cta: idea.cta,
              },
              profileContextPage: activeProfileContext?.pageName || null,
            },
            updatedAt: new Date(),
          })
          .where(eq(scheduledPosts.id, post.id));

        createdPosts.push({
          id: post.id,
          status: post.status,
          scheduledAt: post.scheduledAt,
          platform: post.platform,
          title: idea.title,
        });
      }

      return res.json({
        success: true,
        mode: "viral",
        plan,
        platform: chosenPlatform,
        requested: safeRequested,
        generatedIdeas: generated.ideas.length,
        createdPosts: createdPosts.length,
        skipped: skipped.length,
        posts: createdPosts,
        skippedItems: skipped,
      });
    } catch (error) {
      console.error("[Automation] Run error:", error);
      const message = error instanceof Error ? error.message : "Error interno";
      return res.status(500).json({ error: "Error ejecutando automatización", message });
    }
  });
}
