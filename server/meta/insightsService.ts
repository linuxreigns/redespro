import { db } from "../db";
import { socialConnections } from "../../shared/models/auth";
import { eq, and } from "drizzle-orm";
import { decryptToken } from "../utils/encryption";

const GRAPH_API_VERSION = "v21.0";
const GRAPH_API_BASE = `https://graph.facebook.com/${GRAPH_API_VERSION}`;

export interface InstagramInsights {
  followers: number;
  followersGrowth: number;
  reach: number;
  reachGrowth: number;
  impressions: number;
  profileViews: number;
  websiteClicks: number;
  mediaCount: number;
  engagementRate: number;
  recentPosts: Array<{
    id: string;
    caption: string;
    mediaType: string;
    mediaUrl: string;
    timestamp: string;
    likeCount: number;
    commentsCount: number;
  }>;
}

export interface FacebookInsights {
  pageLikes: number;
  pageFollowers: number;
  pageReach: number;
  pageImpressions: number;
  postEngagements: number;
  recentPosts: Array<{
    id: string;
    message: string;
    createdTime: string;
    likes: number;
    comments: number;
    shares: number;
  }>;
}

export async function getInstagramInsights(userId: string): Promise<InstagramInsights | null> {
  const connection = await db.select()
    .from(socialConnections)
    .where(and(
      eq(socialConnections.userId, userId),
      eq(socialConnections.platform, "instagram")
    ))
    .limit(1);

  if (connection.length === 0) {
    return null;
  }

  const conn = connection[0];
  const igUserId = conn.platformUserId;
  const accessToken = decryptToken(conn.pageAccessToken || conn.accessToken || "");

  try {
    const userResponse = await fetch(
      `${GRAPH_API_BASE}/${igUserId}?fields=followers_count,media_count,username&access_token=${accessToken}`
    );
    
    if (!userResponse.ok) {
      const errorData = await userResponse.json();
      console.error("Instagram user fetch error:", errorData);
      throw new Error(errorData.error?.message || "Error fetching Instagram data");
    }

    const userData = await userResponse.json();

    const mediaResponse = await fetch(
      `${GRAPH_API_BASE}/${igUserId}/media?fields=id,caption,media_type,media_url,thumbnail_url,timestamp,like_count,comments_count&limit=10&access_token=${accessToken}`
    );

    let recentPosts: InstagramInsights["recentPosts"] = [];
    
    if (mediaResponse.ok) {
      const mediaData = await mediaResponse.json();
      recentPosts = (mediaData.data || []).map((post: any) => ({
        id: post.id,
        caption: post.caption || "",
        mediaType: post.media_type,
        mediaUrl: post.media_url || post.thumbnail_url,
        timestamp: post.timestamp,
        likeCount: post.like_count || 0,
        commentsCount: post.comments_count || 0,
      }));
    }

    const totalEngagement = recentPosts.reduce((sum, post) => 
      sum + post.likeCount + post.commentsCount, 0
    );
    const engagementRate = userData.followers_count > 0 && recentPosts.length > 0
      ? (totalEngagement / recentPosts.length / userData.followers_count) * 100
      : 0;

    let insightsData: any = {};
    try {
      const insightsResponse = await fetch(
        `${GRAPH_API_BASE}/${igUserId}/insights?metric=reach,impressions,profile_views,website_clicks&period=day&access_token=${accessToken}`
      );
      
      if (insightsResponse.ok) {
        const rawInsights = await insightsResponse.json();
        for (const metric of rawInsights.data || []) {
          const latestValue = metric.values?.[metric.values.length - 1]?.value || 0;
          insightsData[metric.name] = latestValue;
        }
      }
    } catch (insightsError) {
      console.error("Instagram insights fetch error (non-critical):", insightsError);
    }

    return {
      followers: userData.followers_count || 0,
      followersGrowth: 0,
      reach: insightsData.reach || 0,
      reachGrowth: 0,
      impressions: insightsData.impressions || 0,
      profileViews: insightsData.profile_views || 0,
      websiteClicks: insightsData.website_clicks || 0,
      mediaCount: userData.media_count || 0,
      engagementRate: Math.round(engagementRate * 100) / 100,
      recentPosts,
    };
  } catch (error) {
    console.error("Error fetching Instagram insights:", error);
    throw error;
  }
}

export async function getFacebookInsights(userId: string): Promise<FacebookInsights | null> {
  const connection = await db.select()
    .from(socialConnections)
    .where(and(
      eq(socialConnections.userId, userId),
      eq(socialConnections.platform, "facebook")
    ))
    .limit(1);

  if (connection.length === 0) {
    return null;
  }

  const conn = connection[0];
  const pageId = conn.pageId;
  const accessToken = decryptToken(conn.pageAccessToken || conn.accessToken || "");

  if (!pageId) {
    return null;
  }

  try {
    const pageResponse = await fetch(
      `${GRAPH_API_BASE}/${pageId}?fields=fan_count,followers_count&access_token=${accessToken}`
    );

    if (!pageResponse.ok) {
      const errorData = await pageResponse.json();
      console.error("Facebook page fetch error:", errorData);
      throw new Error(errorData.error?.message || "Error fetching Facebook data");
    }

    const pageData = await pageResponse.json();

    const postsResponse = await fetch(
      `${GRAPH_API_BASE}/${pageId}/posts?fields=id,message,created_time,likes.summary(true),comments.summary(true),shares&limit=10&access_token=${accessToken}`
    );

    let recentPosts: FacebookInsights["recentPosts"] = [];

    if (postsResponse.ok) {
      const postsData = await postsResponse.json();
      recentPosts = (postsData.data || []).map((post: any) => ({
        id: post.id,
        message: post.message || "",
        createdTime: post.created_time,
        likes: post.likes?.summary?.total_count || 0,
        comments: post.comments?.summary?.total_count || 0,
        shares: post.shares?.count || 0,
      }));
    }

    let insightsData: any = {};
    try {
      const insightsResponse = await fetch(
        `${GRAPH_API_BASE}/${pageId}/insights?metric=page_impressions,page_engaged_users,page_post_engagements&period=day&access_token=${accessToken}`
      );

      if (insightsResponse.ok) {
        const rawInsights = await insightsResponse.json();
        for (const metric of rawInsights.data || []) {
          const latestValue = metric.values?.[metric.values.length - 1]?.value || 0;
          insightsData[metric.name] = latestValue;
        }
      }
    } catch (insightsError) {
      console.error("Facebook insights fetch error (non-critical):", insightsError);
    }

    return {
      pageLikes: pageData.fan_count || 0,
      pageFollowers: pageData.followers_count || 0,
      pageReach: insightsData.page_reach || 0,
      pageImpressions: insightsData.page_impressions || 0,
      postEngagements: insightsData.page_post_engagements || 0,
      recentPosts,
    };
  } catch (error) {
    console.error("Error fetching Facebook insights:", error);
    throw error;
  }
}

export async function getAllSocialInsights(userId: string) {
  const [instagram, facebook] = await Promise.allSettled([
    getInstagramInsights(userId),
    getFacebookInsights(userId),
  ]);

  return {
    instagram: instagram.status === "fulfilled" ? instagram.value : null,
    facebook: facebook.status === "fulfilled" ? facebook.value : null,
    instagramError: instagram.status === "rejected" ? instagram.reason?.message : null,
    facebookError: facebook.status === "rejected" ? facebook.reason?.message : null,
  };
}
