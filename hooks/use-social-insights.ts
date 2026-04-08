"use client";

import { useState, useEffect, useCallback } from "react";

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

interface SocialInsightsData {
  instagram: InstagramInsights | null;
  facebook: FacebookInsights | null;
  instagramError: string | null;
  facebookError: string | null;
  activeProfile?: {
    pageId: string;
    pageName: string | null;
  } | null;
}

export function useSocialInsights() {
  const [data, setData] = useState<SocialInsightsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInsights = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/social/insights", {
        credentials: "include",
      });

      if (response.status === 401) {
        setData(null);
        return;
      }

      if (!response.ok) {
        throw new Error("Error al cargar datos de redes sociales");
      }

      const result = await response.json();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  const totalFollowers = 
    (data?.instagram?.followers || 0) + (data?.facebook?.pageFollowers || 0);

  const totalEngagement =
    (data?.instagram?.recentPosts?.reduce(
      (sum, post) => sum + (post.engagement || post.likeCount + post.commentsCount),
      0
    ) || 0) +
    (data?.facebook?.recentPosts?.reduce(
      (sum, post) => sum + post.likes + post.comments + post.shares,
      0
    ) || 0);

  const totalPosts =
    (data?.instagram?.recentPosts?.length || 0) +
    (data?.facebook?.recentPosts?.length || 0);

  const latestInstagramDay = data?.instagram?.dailyMetrics?.[data.instagram.dailyMetrics.length - 1];
  const latestFacebookDay = data?.facebook?.dailyMetrics?.[data.facebook.dailyMetrics.length - 1];

  const instagramProfileViews = data?.instagram?.profileViews ?? latestInstagramDay?.profileViews ?? 0;
  const facebookProfileViews = data?.facebook?.pageViews ?? latestFacebookDay?.pageViews ?? 0;
  const totalProfileViews = instagramProfileViews + facebookProfileViews;

  const instagramWebsiteClicks = data?.instagram?.websiteClicks ?? latestInstagramDay?.websiteClicks ?? 0;
  const facebookWebsiteClicks = data?.facebook?.websiteClicks ?? 0;
  const totalWebsiteClicks = instagramWebsiteClicks + facebookWebsiteClicks;

  const instagramReach = data?.instagram?.reach ?? latestInstagramDay?.reach ?? 0;
  const facebookReachFromDaily = latestFacebookDay?.reach ?? 0;
  const facebookReachFromPosts = data?.facebook?.recentPosts?.reduce((sum, post) => sum + (post.reach || 0), 0) || 0;
  const facebookReach =
    data?.facebook?.pageReach ??
    (facebookReachFromDaily || facebookReachFromPosts);
  const totalReach = instagramReach + facebookReach;

  const totalImpressions =
    (data?.instagram?.impressions || 0) + (data?.facebook?.pageImpressions || 0);

  const hasConnectedAccounts =
    data?.instagram !== null || data?.facebook !== null;

  return {
    data,
    isLoading,
    error,
    refetch: fetchInsights,
    totalFollowers,
    totalEngagement,
    totalPosts,
    totalProfileViews,
    totalWebsiteClicks,
    totalReach,
    totalImpressions,
    hasConnectedAccounts,
  };
}
