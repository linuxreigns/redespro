import { db } from "../db";
import { 
  instagramMetricsHistory, 
  facebookMetricsHistory,
  InsertInstagramMetricsHistory,
  InsertFacebookMetricsHistory 
} from "../../shared/models/auth";
import { eq, desc, and, gte, lte } from "drizzle-orm";
import { getAllSocialInsights } from "../meta/insightsService";

export async function saveCurrentMetrics(userId: string): Promise<{
  instagram: boolean;
  facebook: boolean;
}> {
  const insights = await getAllSocialInsights(userId);
  const result = { instagram: false, facebook: false };

  if (insights.instagram) {
    const ig = insights.instagram;
    const record: InsertInstagramMetricsHistory = {
      userId,
      followers: ig.followers,
      followersChange: ig.followersGrowth,
      reach: ig.reach,
      impressions: ig.impressions,
      profileViews: ig.profileViews,
      websiteClicks: ig.websiteClicks,
      engagementRate: Math.round(ig.engagementRate * 100),
      totalLikes: ig.totalLikes,
      totalComments: ig.totalComments,
      totalShares: ig.totalShares,
      totalSaved: ig.totalSaved,
      storyImpressions: ig.storyMetrics?.totalImpressions || 0,
      storyReach: ig.storyMetrics?.totalReach || 0,
      storyReplies: ig.storyMetrics?.totalReplies || 0,
    };

    await db.insert(instagramMetricsHistory).values(record);
    result.instagram = true;
  }

  if (insights.facebook) {
    const fb = insights.facebook;
    const record: InsertFacebookMetricsHistory = {
      userId,
      pageFollowers: fb.pageFollowers,
      pageLikes: fb.pageLikes,
      pageImpressions: fb.pageImpressions,
      postEngagements: fb.postEngagements,
      websiteClicks: fb.websiteClicks,
      netFansGrowth: fb.netFansGrowth,
      videoViews: fb.videoViews,
      phoneClicks: fb.phoneClicks,
      directionsClicks: fb.directionsClicks,
      ctaClicks: fb.ctaClicks,
    };

    await db.insert(facebookMetricsHistory).values(record);
    result.facebook = true;
  }

  return result;
}

export interface HistoricalMetrics {
  instagram: Array<{
    date: string;
    followers: number;
    reach: number;
    impressions: number;
    profileViews: number;
    websiteClicks: number;
    engagementRate: number;
    totalLikes: number;
    totalComments: number;
  }>;
  facebook: Array<{
    date: string;
    pageFollowers: number;
    pageImpressions: number;
    postEngagements: number;
    websiteClicks: number;
    videoViews: number;
  }>;
  trends: {
    followersGrowth: number;
    reachGrowth: number;
    engagementGrowth: number;
    websiteClicksGrowth: number;
  };
}

export async function getHistoricalMetrics(
  userId: string,
  days: number = 30
): Promise<HistoricalMetrics> {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const [igRecords, fbRecords] = await Promise.all([
    db.select()
      .from(instagramMetricsHistory)
      .where(
        and(
          eq(instagramMetricsHistory.userId, userId),
          gte(instagramMetricsHistory.recordedAt, startDate)
        )
      )
      .orderBy(desc(instagramMetricsHistory.recordedAt))
      .limit(days),
    db.select()
      .from(facebookMetricsHistory)
      .where(
        and(
          eq(facebookMetricsHistory.userId, userId),
          gte(facebookMetricsHistory.recordedAt, startDate)
        )
      )
      .orderBy(desc(facebookMetricsHistory.recordedAt))
      .limit(days),
  ]);

  const instagram = igRecords.reverse().map(r => ({
    date: r.recordedAt.toISOString().split('T')[0],
    followers: r.followers || 0,
    reach: r.reach || 0,
    impressions: r.impressions || 0,
    profileViews: r.profileViews || 0,
    websiteClicks: r.websiteClicks || 0,
    engagementRate: (r.engagementRate || 0) / 100,
    totalLikes: r.totalLikes || 0,
    totalComments: r.totalComments || 0,
  }));

  const facebook = fbRecords.reverse().map(r => ({
    date: r.recordedAt.toISOString().split('T')[0],
    pageFollowers: r.pageFollowers || 0,
    pageImpressions: r.pageImpressions || 0,
    postEngagements: r.postEngagements || 0,
    websiteClicks: r.websiteClicks || 0,
    videoViews: r.videoViews || 0,
  }));

  const trends = calculateTrends(instagram, facebook);

  return { instagram, facebook, trends };
}

function calculateTrends(
  instagram: HistoricalMetrics['instagram'],
  facebook: HistoricalMetrics['facebook']
): HistoricalMetrics['trends'] {
  const trends = {
    followersGrowth: 0,
    reachGrowth: 0,
    engagementGrowth: 0,
    websiteClicksGrowth: 0,
  };

  if (instagram.length >= 2) {
    const first = instagram[0];
    const last = instagram[instagram.length - 1];

    if (first.followers > 0) {
      trends.followersGrowth = Math.round(((last.followers - first.followers) / first.followers) * 100);
    }
    if (first.reach > 0) {
      trends.reachGrowth = Math.round(((last.reach - first.reach) / first.reach) * 100);
    }
    if (first.engagementRate > 0) {
      trends.engagementGrowth = Math.round(((last.engagementRate - first.engagementRate) / first.engagementRate) * 100);
    }

    const firstClicks = first.websiteClicks + (facebook[0]?.websiteClicks || 0);
    const lastClicks = last.websiteClicks + (facebook[facebook.length - 1]?.websiteClicks || 0);
    if (firstClicks > 0) {
      trends.websiteClicksGrowth = Math.round(((lastClicks - firstClicks) / firstClicks) * 100);
    }
  }

  return trends;
}

export async function getLatestMetricsDate(userId: string): Promise<Date | null> {
  const [[igLatest], [fbLatest]] = await Promise.all([
    db.select({ recordedAt: instagramMetricsHistory.recordedAt })
      .from(instagramMetricsHistory)
      .where(eq(instagramMetricsHistory.userId, userId))
      .orderBy(desc(instagramMetricsHistory.recordedAt))
      .limit(1),
    db.select({ recordedAt: facebookMetricsHistory.recordedAt })
      .from(facebookMetricsHistory)
      .where(eq(facebookMetricsHistory.userId, userId))
      .orderBy(desc(facebookMetricsHistory.recordedAt))
      .limit(1),
  ]);

  const igDate = igLatest?.recordedAt;
  const fbDate = fbLatest?.recordedAt;

  if (!igDate && !fbDate) return null;
  if (!igDate) return fbDate!;
  if (!fbDate) return igDate;
  return igDate > fbDate ? igDate : fbDate;
}
