"use client";

import { useState, useEffect, useCallback } from "react";

interface InstagramInsights {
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

interface FacebookInsights {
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

interface SocialInsightsData {
  instagram: InstagramInsights | null;
  facebook: FacebookInsights | null;
  instagramError: string | null;
  facebookError: string | null;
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
      (sum, post) => sum + post.likeCount + post.commentsCount,
      0
    ) || 0) +
    (data?.facebook?.recentPosts?.reduce(
      (sum, post) => sum + post.likes + post.comments + post.shares,
      0
    ) || 0);

  const totalPosts =
    (data?.instagram?.recentPosts?.length || 0) +
    (data?.facebook?.recentPosts?.length || 0);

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
    hasConnectedAccounts,
  };
}
