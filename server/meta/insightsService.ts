import { db } from "../db";
import { socialConnections } from "../../shared/models/auth";
import { eq, and } from "drizzle-orm";
import { decryptToken } from "../utils/encryption";

const GRAPH_API_VERSION = "v21.0";
const GRAPH_API_BASE = `https://graph.facebook.com/${GRAPH_API_VERSION}`;

/** Raw media data from Instagram Graph API */
interface InstagramMediaRaw {
  id: string;
  caption: string | null;
  media_type: string;
  media_url?: string;
  thumbnail_url?: string;
  timestamp: string;
  like_count: number;
  comments_count: number;
  permalink?: string;
}

/** Raw media data from Facebook Graph API */
interface FacebookPostRaw {
  id: string;
  message?: string;
  created_time: string;
  type: string;
  full_picture?: string;
  permalink_url?: string;
  shares?: { count: number };
  likes?: { summary: { total_count: number } };
  comments?: { summary: { total_count: number } };
  reactions?: { summary: { total_count: number } };
}

export interface InstagramPostInsights {
  id: string;
  caption: string;
  mediaType: string;
  mediaUrl: string;
  timestamp: string;
  likeCount: number;
  commentsCount: number;
  reach?: number;
  impressions?: number;
  engagement?: number;
  saved?: number;
  shares?: number;
  plays?: number;
}

export interface AudienceDemographics {
  ageGender: Record<string, number>;
  cities: Record<string, number>;
  countries: Record<string, number>;
}

export interface InstagramStoryInsights {
  id: string;
  mediaType: string;
  mediaUrl: string;
  timestamp: string;
  impressions: number;
  reach: number;
  replies: number;
  tapsForward: number;
  tapsBack: number;
  exits: number;
}

export interface InstagramInsights {
  followers: number;
  followersGrowth: number;
  following: number;
  reach: number;
  reachGrowth: number;
  impressions: number;
  profileViews: number;
  websiteClicks: number;
  emailContacts: number;
  phoneCallClicks: number;
  textMessageClicks: number;
  getDirectionsClicks: number;
  mediaCount: number;
  engagementRate: number;
  totalLikes: number;
  totalComments: number;
  totalSaved: number;
  totalShares: number;
  avgLikesPerPost: number;
  avgCommentsPerPost: number;
  avgReachPerPost: number;
  avgEngagementPerPost: number;
  bestPerformingPost: InstagramPostInsights | null;
  worstPerformingPost: InstagramPostInsights | null;
  recentPosts: InstagramPostInsights[];
  recentStories: InstagramStoryInsights[];
  storyMetrics: {
    totalImpressions: number;
    totalReach: number;
    totalReplies: number;
    avgExitRate: number;
    avgCompletionRate: number;
  };
  audienceDemographics: AudienceDemographics | null;
  dailyMetrics: Array<{
    date: string;
    reach: number;
    impressions: number;
    profileViews: number;
    websiteClicks: number;
    followers: number;
  }>;
  contentTypeBreakdown: {
    images: { count: number; avgEngagement: number };
    videos: { count: number; avgEngagement: number };
    carousels: { count: number; avgEngagement: number };
    reels: { count: number; avgEngagement: number };
  };
  hourlyEngagement: Record<number, number>;
  dayOfWeekEngagement: Record<string, number>;
}

export interface FacebookPostInsights {
  id: string;
  message: string;
  createdTime: string;
  type: string;
  likes: number;
  comments: number;
  shares: number;
  reach?: number;
  impressions?: number;
  engagedUsers?: number;
  clicks?: number;
  reactions?: {
    like: number;
    love: number;
    wow: number;
    haha: number;
    sad: number;
    angry: number;
  };
}

export interface FacebookInsights {
  pageLikes: number;
  pageLikesGrowth: number;
  pageFollowers: number;
  pageFollowersGrowth: number;
  pageReach: number;
  pageReachGrowth: number;
  pageImpressions: number;
  pageImpressionsGrowth: number;
  pageViews: number;
  pageViewsGrowth: number;
  postEngagements: number;
  postEngagementsGrowth: number;
  pageEngagedUsers: number;
  websiteClicks: number;
  ctaClicks: number;
  phoneClicks: number;
  directionsClicks: number;
  newFans: number;
  unlikes: number;
  netFansGrowth: number;
  videoViews: number;
  videoViewTime: number;
  avgVideoViews: number;
  totalReactions: number;
  totalComments: number;
  totalShares: number;
  avgReachPerPost: number;
  avgEngagementPerPost: number;
  bestPerformingPost: FacebookPostInsights | null;
  recentPosts: FacebookPostInsights[];
  audienceDemographics: AudienceDemographics | null;
  dailyMetrics: Array<{
    date: string;
    reach: number;
    impressions: number;
    pageViews: number;
    engagedUsers: number;
    newFans: number;
  }>;
  hourlyEngagement: Record<number, number>;
  dayOfWeekEngagement: Record<string, number>;
  topCities: Array<{ city: string; fans: number }>;
  topCountries: Array<{ country: string; fans: number }>;
}

async function fetchWithRetry(url: string, retries = 2): Promise<any> {
  for (let i = 0; i <= retries; i++) {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        const error = await response.json();
        if (i === retries) throw new Error(error.error?.message || "API error");
        continue;
      }
      return await response.json();
    } catch (error) {
      if (i === retries) throw error;
    }
  }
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
    const userData = await fetchWithRetry(
      `${GRAPH_API_BASE}/${igUserId}?fields=followers_count,follows_count,media_count,username,biography,website&access_token=${accessToken}`
    );

    const mediaResponse = await fetchWithRetry(
      `${GRAPH_API_BASE}/${igUserId}/media?fields=id,caption,media_type,media_url,thumbnail_url,timestamp,like_count,comments_count,permalink&limit=25&access_token=${accessToken}`
    );

    let recentPosts: InstagramPostInsights[] = [];
    const mediaData: InstagramMediaRaw[] = mediaResponse.data || [];

    // Rate limiting: Process media insights in batches to avoid API rate limits
    // Meta Graph API has rate limits - batch processing prevents hitting them
    const BATCH_SIZE = 8; // Process 8 posts at a time
    const RATE_LIMIT_DELAY = 100; // 100ms between batches

    const fetchPostInsights = async (post: InstagramMediaRaw) => {
      const postInsights: Record<string, number> = {};
      try {
        const metricsToFetch = post.media_type === "VIDEO" || post.media_type === "REEL"
          ? "impressions,reach,saved,shares,plays,total_interactions"
          : "impressions,reach,saved,shares,total_interactions";

        const insightsResp = await fetch(
          `${GRAPH_API_BASE}/${post.id}/insights?metric=${metricsToFetch}&access_token=${accessToken}`
        );
        if (insightsResp.ok) {
          const insightsData = await insightsResp.json();
          for (const metric of insightsData.data || []) {
            postInsights[metric.name] = metric.values?.[0]?.value || 0;
          }
        }
      } catch (e) {
        console.error("Error fetching post insights:", e);
      }

      return {
        id: post.id,
        caption: post.caption || "",
        mediaType: post.media_type,
        mediaUrl: post.media_url || post.thumbnail_url || "",
        timestamp: post.timestamp,
        likeCount: post.like_count || 0,
        commentsCount: post.comments_count || 0,
        reach: postInsights.reach || 0,
        impressions: postInsights.impressions || 0,
        engagement: postInsights.total_interactions || (post.like_count || 0) + (post.comments_count || 0),
        saved: postInsights.saved || 0,
        shares: postInsights.shares || 0,
        plays: postInsights.plays || 0,
      };
    };

    // Process in batches with rate limiting
    const batches = [];
    for (let i = 0; i < mediaData.length; i += BATCH_SIZE) {
      batches.push(mediaData.slice(i, i + BATCH_SIZE));
    }

    const batchResults: InstagramPostInsights[] = [];
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      const batchPromises = batch.map(post => fetchPostInsights(post));
      const batchResultsPartial = await Promise.all(batchPromises);
      batchResults.push(...batchResultsPartial);

      // Add delay between batches (except for the last batch)
      if (i < batches.length - 1) {
        await new Promise(resolve => setTimeout(resolve, RATE_LIMIT_DELAY));
      }
    }

    recentPosts = batchResults;

    const totalLikes = recentPosts.reduce((sum, p) => sum + p.likeCount, 0);
    const totalComments = recentPosts.reduce((sum, p) => sum + p.commentsCount, 0);
    const totalSaved = recentPosts.reduce((sum, p) => sum + (p.saved || 0), 0);
    const totalShares = recentPosts.reduce((sum, p) => sum + (p.shares || 0), 0);
    const totalReach = recentPosts.reduce((sum, p) => sum + (p.reach || 0), 0);
    const totalEngagement = recentPosts.reduce((sum, p) => sum + (p.engagement || 0), 0);

    const engagementRate = userData.followers_count > 0 && recentPosts.length > 0
      ? (totalEngagement / recentPosts.length / userData.followers_count) * 100
      : 0;

    const sortedByEngagement = [...recentPosts].sort((a, b) => (b.engagement || 0) - (a.engagement || 0));

    const contentTypeBreakdown = {
      images: { count: 0, avgEngagement: 0 },
      videos: { count: 0, avgEngagement: 0 },
      carousels: { count: 0, avgEngagement: 0 },
      reels: { count: 0, avgEngagement: 0 },
    };

    const imageEngagements: number[] = [];
    const videoEngagements: number[] = [];
    const carouselEngagements: number[] = [];
    const reelEngagements: number[] = [];

    for (const post of recentPosts) {
      const eng = post.engagement || 0;
      if (post.mediaType === "IMAGE") {
        contentTypeBreakdown.images.count++;
        imageEngagements.push(eng);
      } else if (post.mediaType === "VIDEO") {
        contentTypeBreakdown.videos.count++;
        videoEngagements.push(eng);
      } else if (post.mediaType === "CAROUSEL_ALBUM") {
        contentTypeBreakdown.carousels.count++;
        carouselEngagements.push(eng);
      } else if (post.mediaType === "REEL") {
        contentTypeBreakdown.reels.count++;
        reelEngagements.push(eng);
      }
    }

    if (imageEngagements.length) contentTypeBreakdown.images.avgEngagement = Math.round(imageEngagements.reduce((a, b) => a + b, 0) / imageEngagements.length);
    if (videoEngagements.length) contentTypeBreakdown.videos.avgEngagement = Math.round(videoEngagements.reduce((a, b) => a + b, 0) / videoEngagements.length);
    if (carouselEngagements.length) contentTypeBreakdown.carousels.avgEngagement = Math.round(carouselEngagements.reduce((a, b) => a + b, 0) / carouselEngagements.length);
    if (reelEngagements.length) contentTypeBreakdown.reels.avgEngagement = Math.round(reelEngagements.reduce((a, b) => a + b, 0) / reelEngagements.length);

    const hourlyEngagement: Record<number, number> = {};
    const dayOfWeekEngagement: Record<string, number> = {};
    const days = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];

    for (const post of recentPosts) {
      const date = new Date(post.timestamp);
      const hour = date.getHours();
      const day = days[date.getDay()];
      const eng = post.engagement || 0;
      
      hourlyEngagement[hour] = (hourlyEngagement[hour] || 0) + eng;
      dayOfWeekEngagement[day] = (dayOfWeekEngagement[day] || 0) + eng;
    }

    const accountInsights: any = {};
    const dailyMetrics: any[] = [];
    
    try {
      const insightsResponse = await fetch(
        `${GRAPH_API_BASE}/${igUserId}/insights?metric=reach,impressions,profile_views,website_clicks,email_contacts,phone_call_clicks,text_message_clicks,get_directions_clicks&period=day&access_token=${accessToken}`
      );
      
      if (insightsResponse.ok) {
        const rawInsights = await insightsResponse.json();
        for (const metric of rawInsights.data || []) {
          const values = metric.values || [];
          const latestValue = values[values.length - 1]?.value || 0;
          accountInsights[metric.name] = latestValue;
          
          if (metric.name === "reach" || metric.name === "impressions" || metric.name === "profile_views" || metric.name === "website_clicks") {
            for (const v of values) {
              const dateStr = v.end_time?.split("T")[0];
              let dayEntry = dailyMetrics.find(d => d.date === dateStr);
              if (!dayEntry) {
                dayEntry = { date: dateStr, reach: 0, impressions: 0, profileViews: 0, websiteClicks: 0, followers: 0 };
                dailyMetrics.push(dayEntry);
              }
              if (metric.name === "reach") dayEntry.reach = v.value || 0;
              if (metric.name === "impressions") dayEntry.impressions = v.value || 0;
              if (metric.name === "profile_views") dayEntry.profileViews = v.value || 0;
              if (metric.name === "website_clicks") dayEntry.websiteClicks = v.value || 0;
            }
          }
        }
      }
    } catch (e) {
      console.error("Instagram account insights error:", e);
    }

    let audienceDemographics: AudienceDemographics | null = null;
    try {
      const demoResponse = await fetch(
        `${GRAPH_API_BASE}/${igUserId}/insights?metric=follower_demographics&period=lifetime&metric_type=total_value&breakdown=age,gender&access_token=${accessToken}`
      );
      
      if (demoResponse.ok) {
        const demoData = await demoResponse.json();
        const ageGender: Record<string, number> = {};
        
        for (const metric of demoData.data || []) {
          if (metric.name === "follower_demographics") {
            const breakdowns = metric.total_value?.breakdowns?.[0]?.results || [];
            for (const item of breakdowns) {
              const dims = item.dimension_values || [];
              const key = dims.join("_");
              ageGender[key] = item.value || 0;
            }
          }
        }
        
        const cityResponse = await fetch(
          `${GRAPH_API_BASE}/${igUserId}/insights?metric=follower_demographics&period=lifetime&metric_type=total_value&breakdown=city&access_token=${accessToken}`
        );
        
        const cities: Record<string, number> = {};
        if (cityResponse.ok) {
          const cityData = await cityResponse.json();
          for (const metric of cityData.data || []) {
            if (metric.name === "follower_demographics") {
              const breakdowns = metric.total_value?.breakdowns?.[0]?.results || [];
              for (const item of breakdowns) {
                const city = item.dimension_values?.[0] || "Unknown";
                cities[city] = item.value || 0;
              }
            }
          }
        }
        
        const countryResponse = await fetch(
          `${GRAPH_API_BASE}/${igUserId}/insights?metric=follower_demographics&period=lifetime&metric_type=total_value&breakdown=country&access_token=${accessToken}`
        );
        
        const countries: Record<string, number> = {};
        if (countryResponse.ok) {
          const countryData = await countryResponse.json();
          for (const metric of countryData.data || []) {
            if (metric.name === "follower_demographics") {
              const breakdowns = metric.total_value?.breakdowns?.[0]?.results || [];
              for (const item of breakdowns) {
                const country = item.dimension_values?.[0] || "Unknown";
                countries[country] = item.value || 0;
              }
            }
          }
        }
        
        if (Object.keys(ageGender).length || Object.keys(cities).length || Object.keys(countries).length) {
          audienceDemographics = { ageGender, cities, countries };
        }
      }
    } catch (e) {
      console.error("Instagram demographics error:", e);
    }

    dailyMetrics.sort((a, b) => a.date.localeCompare(b.date));

    let recentStories: InstagramStoryInsights[] = [];
    const storyMetrics = {
      totalImpressions: 0,
      totalReach: 0,
      totalReplies: 0,
      avgExitRate: 0,
      avgCompletionRate: 0,
    };
    
    try {
      const storiesResponse = await fetch(
        `${GRAPH_API_BASE}/${igUserId}/stories?fields=id,media_type,media_url,timestamp&access_token=${accessToken}`
      );
      
      if (storiesResponse.ok) {
        const storiesData = await storiesResponse.json();
        const stories = storiesData.data || [];
        
        const storyInsightsPromises = stories.map(async (story: any) => {
          const insights: any = {};
          try {
            const insightsResp = await fetch(
              `${GRAPH_API_BASE}/${story.id}/insights?metric=impressions,reach,replies,taps_forward,taps_back,exits&access_token=${accessToken}`
            );
            if (insightsResp.ok) {
              const insightsData = await insightsResp.json();
              for (const metric of insightsData.data || []) {
                insights[metric.name] = metric.values?.[0]?.value || 0;
              }
            }
          } catch (e) {
            console.error("Error fetching story insights:", e);
          }
          
          return {
            id: story.id,
            mediaType: story.media_type,
            mediaUrl: story.media_url || "",
            timestamp: story.timestamp,
            impressions: insights.impressions || 0,
            reach: insights.reach || 0,
            replies: insights.replies || 0,
            tapsForward: insights.taps_forward || 0,
            tapsBack: insights.taps_back || 0,
            exits: insights.exits || 0,
          };
        });
        
        recentStories = await Promise.all(storyInsightsPromises);
        
        if (recentStories.length > 0) {
          storyMetrics.totalImpressions = recentStories.reduce((s, st) => s + st.impressions, 0);
          storyMetrics.totalReach = recentStories.reduce((s, st) => s + st.reach, 0);
          storyMetrics.totalReplies = recentStories.reduce((s, st) => s + st.replies, 0);
          
          const totalExits = recentStories.reduce((s, st) => s + st.exits, 0);
          const totalForward = recentStories.reduce((s, st) => s + st.tapsForward, 0);
          
          storyMetrics.avgExitRate = storyMetrics.totalImpressions > 0 
            ? Math.round((totalExits / storyMetrics.totalImpressions) * 100 * 10) / 10
            : 0;
          storyMetrics.avgCompletionRate = storyMetrics.totalImpressions > 0
            ? Math.round(((storyMetrics.totalImpressions - totalExits) / storyMetrics.totalImpressions) * 100 * 10) / 10
            : 0;
        }
      }
    } catch (e) {
      console.error("Instagram stories error:", e);
    }

    let reachGrowth = 0;
    if (dailyMetrics.length >= 2) {
      const recent = dailyMetrics.slice(-3).reduce((s, d) => s + d.reach, 0);
      const previous = dailyMetrics.slice(-6, -3).reduce((s, d) => s + d.reach, 0);
      if (previous > 0) reachGrowth = Math.round(((recent - previous) / previous) * 100);
    }

    return {
      followers: userData.followers_count || 0,
      followersGrowth: 0,
      following: userData.follows_count || 0,
      reach: accountInsights.reach || 0,
      reachGrowth,
      impressions: accountInsights.impressions || 0,
      profileViews: accountInsights.profile_views || 0,
      websiteClicks: accountInsights.website_clicks || 0,
      emailContacts: accountInsights.email_contacts || 0,
      phoneCallClicks: accountInsights.phone_call_clicks || 0,
      textMessageClicks: accountInsights.text_message_clicks || 0,
      getDirectionsClicks: accountInsights.get_directions_clicks || 0,
      mediaCount: userData.media_count || 0,
      engagementRate: Math.round(engagementRate * 100) / 100,
      totalLikes,
      totalComments,
      totalSaved,
      totalShares,
      avgLikesPerPost: recentPosts.length ? Math.round(totalLikes / recentPosts.length) : 0,
      avgCommentsPerPost: recentPosts.length ? Math.round(totalComments / recentPosts.length * 10) / 10 : 0,
      avgReachPerPost: recentPosts.length ? Math.round(totalReach / recentPosts.length) : 0,
      avgEngagementPerPost: recentPosts.length ? Math.round(totalEngagement / recentPosts.length) : 0,
      bestPerformingPost: sortedByEngagement[0] || null,
      worstPerformingPost: sortedByEngagement[sortedByEngagement.length - 1] || null,
      recentPosts,
      recentStories,
      storyMetrics,
      audienceDemographics,
      dailyMetrics,
      contentTypeBreakdown,
      hourlyEngagement,
      dayOfWeekEngagement,
    };
  } catch (error) {
    console.error("Error fetching Instagram insights:", error);
    throw error;
  }
}

export async function getFacebookInsights(userId: string): Promise<FacebookInsights | null> {
  console.log("[Facebook Insights] Fetching for user:", userId);
  
  const connection = await db.select()
    .from(socialConnections)
    .where(and(
      eq(socialConnections.userId, userId),
      eq(socialConnections.platform, "facebook")
    ))
    .limit(1);

  if (connection.length === 0) {
    console.log("[Facebook Insights] No Facebook connection found in database");
    return null;
  }

  const conn = connection[0];
  console.log("[Facebook Insights] Connection found - pageId:", conn.pageId, "pageName:", conn.pageName);
  
  const pageId = conn.pageId;
  const accessToken = decryptToken(conn.pageAccessToken || conn.accessToken || "");

  if (!pageId) {
    console.log("[Facebook Insights] No pageId in connection");
    return null;
  }
  
  if (!accessToken) {
    console.log("[Facebook Insights] No access token available");
    return null;
  }

  try {
    const pageData = await fetchWithRetry(
      `${GRAPH_API_BASE}/${pageId}?fields=fan_count,followers_count,about,website,phone,emails&access_token=${accessToken}`
    ).catch((e) => {
      console.error("[Facebook Insights] Page profile fetch failed:", (e as Error)?.message || e);
      return {};
    });

    const postsResponse = await fetchWithRetry(
      `${GRAPH_API_BASE}/${pageId}/posts?fields=id,message,created_time,reactions.summary(total_count),comments.summary(total_count),shares&limit=25&access_token=${accessToken}`
    ).catch((e) => {
      console.error("[Facebook Insights] Posts fetch failed:", (e as Error)?.message || e);
      return { data: [] };
    });

    let recentPosts: FacebookPostInsights[] = [];
    const postsData: FacebookPostRaw[] = postsResponse.data || [];

    // Rate limiting: Process post insights in batches to avoid API rate limits
    const BATCH_SIZE = 8;
    const RATE_LIMIT_DELAY = 100;

    const fetchPostInsights = async (post: FacebookPostRaw) => {
      const postInsights: Record<string, number> = {};
      try {
        const insightsResp = await fetch(
          `${GRAPH_API_BASE}/${post.id}/insights?metric=post_impressions,post_reach,post_engaged_users,post_clicks&access_token=${accessToken}`
        );
        if (insightsResp.ok) {
          const insightsData = await insightsResp.json();
          for (const metric of insightsData.data || []) {
            postInsights[metric.name] = metric.values?.[0]?.value || 0;
          }
        }
      } catch (e) {
        console.error("Error fetching FB post insights:", e);
      }

      return {
        id: post.id,
        message: post.message || "",
        createdTime: post.created_time,
        type: "status",
        likes: post.reactions?.summary?.total_count || 0,
        comments: post.comments?.summary?.total_count || 0,
        shares: post.shares?.count || 0,
        reach: postInsights.post_reach || 0,
        impressions: postInsights.post_impressions || 0,
        engagedUsers: postInsights.post_engaged_users || 0,
        clicks: postInsights.post_clicks || 0,
        reactions: {
          like: post.reactions?.summary?.total_count || 0,
          love: 0,
          wow: 0,
          haha: 0,
          sad: 0,
          angry: 0,
        },
      };
    };

    // Process in batches with rate limiting
    const batches = [];
    for (let i = 0; i < postsData.length; i += BATCH_SIZE) {
      batches.push(postsData.slice(i, i + BATCH_SIZE));
    }

    const batchResults: FacebookPostInsights[] = [];
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      const batchPromises = batch.map(post => fetchPostInsights(post));
      const batchResultsPartial = await Promise.all(batchPromises);
      batchResults.push(...batchResultsPartial);

      if (i < batches.length - 1) {
        await new Promise(resolve => setTimeout(resolve, RATE_LIMIT_DELAY));
      }
    }

    recentPosts = batchResults;

    const totalReactions = recentPosts.reduce((sum, p) => sum + p.likes, 0);
    const totalComments = recentPosts.reduce((sum, p) => sum + p.comments, 0);
    const totalShares = recentPosts.reduce((sum, p) => sum + p.shares, 0);
    const totalReach = recentPosts.reduce((sum, p) => sum + (p.reach || 0), 0);
    const totalEngagement = recentPosts.reduce((sum, p) => sum + (p.engagedUsers || 0), 0);

    const sortedByEngagement = [...recentPosts].sort((a, b) => 
      ((b.engagedUsers || 0) + b.likes + b.comments + b.shares) - 
      ((a.engagedUsers || 0) + a.likes + a.comments + a.shares)
    );

    const hourlyEngagement: Record<number, number> = {};
    const dayOfWeekEngagement: Record<string, number> = {};
    const days = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];

    for (const post of recentPosts) {
      const date = new Date(post.createdTime);
      const hour = date.getHours();
      const day = days[date.getDay()];
      const eng = (post.engagedUsers || 0) + post.likes + post.comments + post.shares;
      
      hourlyEngagement[hour] = (hourlyEngagement[hour] || 0) + eng;
      dayOfWeekEngagement[day] = (dayOfWeekEngagement[day] || 0) + eng;
    }

    const pageInsights: any = {};
    const dailyMetrics: any[] = [];
    
    try {
      const insightsResponse = await fetch(
        `${GRAPH_API_BASE}/${pageId}/insights?metric=page_reach,page_impressions,page_engaged_users,page_post_engagements,page_views_total,page_fans,page_fan_adds,page_fan_removes,page_actions_post_reactions_total,page_website_clicks_logged_in_unique,page_call_phone_clicks_logged_in_unique,page_get_directions_clicks_logged_in_unique,page_video_views,page_video_view_time&period=day&access_token=${accessToken}`
      );
      
      if (insightsResponse.ok) {
        const rawInsights = await insightsResponse.json();
        for (const metric of rawInsights.data || []) {
          const values = metric.values || [];
          const latestValue = values[values.length - 1]?.value || 0;
          pageInsights[metric.name] = latestValue;
          
          for (const v of values) {
            const dateStr = v.end_time?.split("T")[0];
            if (!dateStr) continue;
            
            let dayEntry = dailyMetrics.find(d => d.date === dateStr);
            if (!dayEntry) {
              dayEntry = { date: dateStr, reach: 0, impressions: 0, pageViews: 0, engagedUsers: 0, newFans: 0 };
              dailyMetrics.push(dayEntry);
            }
            if (metric.name === "page_reach") dayEntry.reach = v.value || 0;
            if (metric.name === "page_impressions") dayEntry.impressions = v.value || 0;
            if (metric.name === "page_views_total") dayEntry.pageViews = v.value || 0;
            if (metric.name === "page_engaged_users") dayEntry.engagedUsers = v.value || 0;
            if (metric.name === "page_fan_adds") dayEntry.newFans = v.value || 0;
          }
        }
      }
    } catch (e) {
      console.error("Facebook page insights error:", e);
    }

    let audienceDemographics: AudienceDemographics | null = null;
    let topCities: Array<{ city: string; fans: number }> = [];
    let topCountries: Array<{ country: string; fans: number }> = [];
    
    try {
      const demoResponse = await fetch(
        `${GRAPH_API_BASE}/${pageId}/insights?metric=page_fans_gender_age,page_fans_city,page_fans_country&period=lifetime&access_token=${accessToken}`
      );
      
      if (demoResponse.ok) {
        const demoData = await demoResponse.json();
        const ageGender: Record<string, number> = {};
        const cities: Record<string, number> = {};
        const countries: Record<string, number> = {};
        
        for (const metric of demoData.data || []) {
          const val = metric.values?.[0]?.value || {};
          if (metric.name === "page_fans_gender_age") {
            Object.assign(ageGender, val);
          } else if (metric.name === "page_fans_city") {
            Object.assign(cities, val);
          } else if (metric.name === "page_fans_country") {
            Object.assign(countries, val);
          }
        }
        
        if (Object.keys(ageGender).length || Object.keys(cities).length || Object.keys(countries).length) {
          audienceDemographics = { ageGender, cities, countries };
        }
        
        topCities = Object.entries(cities)
          .map(([city, fans]) => ({ city, fans }))
          .sort((a, b) => b.fans - a.fans)
          .slice(0, 10);
          
        topCountries = Object.entries(countries)
          .map(([country, fans]) => ({ country, fans }))
          .sort((a, b) => b.fans - a.fans)
          .slice(0, 10);
      }
    } catch (e) {
      console.error("Facebook demographics error:", e);
    }

    dailyMetrics.sort((a, b) => a.date.localeCompare(b.date));

    return {
      pageLikes: pageData.fan_count || 0,
      pageLikesGrowth: 0,
      pageFollowers: pageData.followers_count || 0,
      pageFollowersGrowth: 0,
      pageReach: pageInsights.page_reach || 0,
      pageReachGrowth: 0,
      pageImpressions: pageInsights.page_impressions || 0,
      pageImpressionsGrowth: 0,
      pageViews: pageInsights.page_views_total || 0,
      pageViewsGrowth: 0,
      postEngagements: pageInsights.page_post_engagements || 0,
      postEngagementsGrowth: 0,
      pageEngagedUsers: pageInsights.page_engaged_users || 0,
      websiteClicks: pageInsights.page_website_clicks_logged_in_unique || 0,
      ctaClicks: pageInsights.page_call_to_action_clicks_logged_in_unique || 0,
      phoneClicks: pageInsights.page_call_phone_clicks_logged_in_unique || 0,
      directionsClicks: pageInsights.page_get_directions_clicks_logged_in_unique || 0,
      newFans: pageInsights.page_fan_adds || 0,
      unlikes: pageInsights.page_fan_removes || 0,
      netFansGrowth: (pageInsights.page_fan_adds || 0) - (pageInsights.page_fan_removes || 0),
      videoViews: pageInsights.page_video_views || 0,
      videoViewTime: pageInsights.page_video_view_time || 0,
      avgVideoViews: recentPosts.filter(p => p.type === "video").length > 0
        ? Math.round((pageInsights.page_video_views || 0) / recentPosts.filter(p => p.type === "video").length)
        : 0,
      totalReactions,
      totalComments,
      totalShares,
      avgReachPerPost: recentPosts.length ? Math.round(totalReach / recentPosts.length) : 0,
      avgEngagementPerPost: recentPosts.length ? Math.round(totalEngagement / recentPosts.length) : 0,
      bestPerformingPost: sortedByEngagement[0] || null,
      recentPosts,
      audienceDemographics,
      dailyMetrics,
      hourlyEngagement,
      dayOfWeekEngagement,
      topCities,
      topCountries,
    };
  } catch (error: any) {
    console.error("[Facebook Insights] Error:", error?.message || error);
    // Fallback no-bloqueante: permite mostrar resumen FB aunque fallen insights avanzados.
    return {
      pageLikes: 0,
      pageLikesGrowth: 0,
      pageFollowers: 0,
      pageFollowersGrowth: 0,
      pageReach: 0,
      pageReachGrowth: 0,
      pageImpressions: 0,
      pageImpressionsGrowth: 0,
      pageViews: 0,
      pageViewsGrowth: 0,
      postEngagements: 0,
      postEngagementsGrowth: 0,
      pageEngagedUsers: 0,
      websiteClicks: 0,
      ctaClicks: 0,
      phoneClicks: 0,
      directionsClicks: 0,
      newFans: 0,
      unlikes: 0,
      netFansGrowth: 0,
      videoViews: 0,
      videoViewTime: 0,
      avgVideoViews: 0,
      totalReactions: 0,
      totalComments: 0,
      totalShares: 0,
      avgReachPerPost: 0,
      avgEngagementPerPost: 0,
      bestPerformingPost: null,
      recentPosts: [],
      audienceDemographics: null,
      dailyMetrics: [],
      hourlyEngagement: {},
      dayOfWeekEngagement: {},
      topCities: [],
      topCountries: [],
    };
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

export function generateAIRecommendations(
  instagram: InstagramInsights | null,
  facebook: FacebookInsights | null
): string[] {
  const recommendations: string[] = [];
  
  if (instagram) {
    if (instagram.engagementRate < 1) {
      recommendations.push("Tu tasa de engagement en Instagram está por debajo del promedio (1-3%). Prueba usar más llamados a la acción en tus captions y responde a todos los comentarios en menos de 1 hora.");
    } else if (instagram.engagementRate >= 3) {
      recommendations.push("¡Excelente tasa de engagement en Instagram! Mantén la estrategia actual y considera colaboraciones con cuentas similares para ampliar tu alcance.");
    }
    
    if (instagram.websiteClicks < 10) {
      recommendations.push("Los clics a tu sitio web desde Instagram son bajos. Usa el sticker de enlace en Stories y menciona tu bio link en tus publicaciones.");
    }
    
    if (instagram.profileViews > 0 && instagram.websiteClicks / instagram.profileViews < 0.05) {
      recommendations.push("Solo el " + Math.round((instagram.websiteClicks / instagram.profileViews) * 100) + "% de las visitas a tu perfil hacen clic en tu web. Optimiza tu bio con una propuesta de valor clara y un CTA fuerte.");
    }
    
    const bestType = Object.entries(instagram.contentTypeBreakdown)
      .filter(([_, data]) => data.count > 0)
      .sort((a, b) => b[1].avgEngagement - a[1].avgEngagement)[0];
    
    if (bestType) {
      const typeNames: Record<string, string> = {
        images: "imágenes",
        videos: "videos",
        carousels: "carruseles",
        reels: "reels"
      };
      recommendations.push(`Tu mejor tipo de contenido son los ${typeNames[bestType[0]]} con ${bestType[1].avgEngagement} interacciones promedio. Aumenta este formato para maximizar engagement.`);
    }
    
    const topHours = Object.entries(instagram.hourlyEngagement)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([h]) => `${h}:00`);
    
    if (topHours.length) {
      recommendations.push(`Tus mejores horas para publicar en Instagram son: ${topHours.join(", ")}. Programa tu contenido en estos horarios.`);
    }
    
    const topDays = Object.entries(instagram.dayOfWeekEngagement)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([d]) => d.charAt(0).toUpperCase() + d.slice(1));
    
    if (topDays.length) {
      recommendations.push(`Los días con más engagement son ${topDays.join(" y ")}. Prioriza publicar contenido importante estos días.`);
    }
    
    if (instagram.totalSaved > instagram.totalLikes * 0.1) {
      recommendations.push("Tu contenido tiene alta tasa de guardados - esto indica contenido valioso. Crea más contenido educativo o de referencia que la gente quiera guardar.");
    }
  }
  
  if (facebook) {
    if (facebook.pageViews > 0 && facebook.websiteClicks / facebook.pageViews < 0.03) {
      recommendations.push("Los clics a tu web desde Facebook son bajos. Añade botones de CTA claros en tus publicaciones y actualiza el botón de acción de tu página.");
    }
    
    if (facebook.videoViews > 0) {
      const avgViewTime = facebook.videoViewTime / facebook.videoViews;
      if (avgViewTime < 10000) {
        recommendations.push("El tiempo promedio de visualización de tus videos es bajo. Captura la atención en los primeros 3 segundos con un gancho visual fuerte.");
      }
    }
    
    if (facebook.netFansGrowth < 0) {
      recommendations.push("Estás perdiendo más fans de los que ganas. Revisa tu estrategia de contenido y asegúrate de no publicar demasiado o muy poco.");
    }
    
    const topHours = Object.entries(facebook.hourlyEngagement)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([h]) => `${h}:00`);
    
    if (topHours.length) {
      recommendations.push(`Tus mejores horas para publicar en Facebook son: ${topHours.join(", ")}. Aprovecha estos picos de actividad.`);
    }
    
    if (facebook.topCities.length && facebook.topCities[0].fans > 100) {
      recommendations.push(`Tu audiencia principal está en ${facebook.topCities[0].city}. Considera crear contenido localizado o promociones específicas para esta ciudad.`);
    }
  }
  
  if (!instagram && !facebook) {
    recommendations.push("Conecta tus cuentas de Instagram y Facebook para recibir recomendaciones personalizadas basadas en datos reales.");
  }
  
  if (recommendations.length === 0) {
    recommendations.push("Continúa con tu estrategia actual y monitorea los cambios en métricas semanalmente para identificar tendencias.");
  }
  
  return recommendations;
}
