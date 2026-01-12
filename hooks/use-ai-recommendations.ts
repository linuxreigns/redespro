"use client"

import { useState, useCallback } from "react"
import { csrfFetch } from "./use-csrf"

interface SuggestedAction {
  type: "create_post" | "schedule_series" | "update_schedule" | "create_story"
  platform: "instagram" | "facebook" | "both"
  suggestedContent?: string
  suggestedTime?: string
}

interface AIRecommendation {
  title: string
  description: string
  priority: "alta" | "media" | "baja"
  category: "engagement" | "reach" | "website" | "content" | "timing" | "stories"
  actionItems: string[]
  suggestedAction?: SuggestedAction
}

interface AnalysisResult {
  summary: string
  recommendations: AIRecommendation[]
  insights: {
    strengths: string[]
    opportunities: string[]
    concerns: string[]
  }
  bestPostingTimes: {
    days: string[]
    hours: string[]
  }
}

interface SocialData {
  instagram?: any
  facebook?: any
}

interface UseAIRecommendationsResult {
  analysis: AnalysisResult | null
  isGenerating: boolean
  error: string | null
  generateRecommendations: (socialData: SocialData) => Promise<void>
  applyRecommendation: (rec: AIRecommendation) => Promise<{ success: boolean; postId?: string }>
}

export function useAIRecommendations(): UseAIRecommendationsResult {
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const generateRecommendations = useCallback(async (socialData: SocialData) => {
    if (!socialData?.instagram && !socialData?.facebook) {
      setError("Necesitas conectar al menos una red social")
      return
    }

    setIsGenerating(true)
    setError(null)

    try {
      const instagramMetrics = socialData.instagram ? {
        followers: socialData.instagram.followers,
        followersChange: socialData.instagram.followersGrowth || 0,
        reach: socialData.instagram.reach,
        reachGrowth: socialData.instagram.reachGrowth || 0,
        impressions: socialData.instagram.impressions,
        profileViews: socialData.instagram.profileViews,
        websiteClicks: socialData.instagram.websiteClicks,
        engagementRate: socialData.instagram.engagementRate,
        totalLikes: socialData.instagram.totalLikes,
        totalComments: socialData.instagram.totalComments,
        totalShares: socialData.instagram.totalShares || 0,
        totalSaved: socialData.instagram.totalSaved || 0,
        storyMetrics: socialData.instagram.storyMetrics,
        contentTypeBreakdown: socialData.instagram.contentTypeBreakdown,
        hourlyEngagement: socialData.instagram.hourlyEngagement,
        dayOfWeekEngagement: socialData.instagram.dayOfWeekEngagement,
      } : null

      const facebookMetrics = socialData.facebook ? {
        pageFollowers: socialData.facebook.pageFollowers,
        pageLikes: socialData.facebook.pageLikes,
        pageImpressions: socialData.facebook.pageImpressions,
        postEngagements: socialData.facebook.postEngagements,
        websiteClicks: socialData.facebook.websiteClicks || 0,
        netFansGrowth: socialData.facebook.netFansGrowth || 0,
        videoViews: socialData.facebook.videoViews || 0,
        videoViewTime: socialData.facebook.videoViewTime || 0,
        hourlyEngagement: socialData.facebook.hourlyEngagement,
        dayOfWeekEngagement: socialData.facebook.dayOfWeekEngagement,
      } : null

      const onboardingData = typeof window !== 'undefined' 
        ? JSON.parse(localStorage.getItem("onboardingData") || "{}") 
        : {}

      const response = await csrfFetch("/api/ai/analyze-insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instagram: instagramMetrics,
          facebook: facebookMetrics,
          businessType: onboardingData.businessType || "",
          businessDescription: onboardingData.businessDescription || "",
          goals: onboardingData.goals || [],
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Error al generar recomendaciones")
      }

      const data = await response.json()
      setAnalysis(data)
    } catch (err: any) {
      setError(err.message || "Error al generar recomendaciones")
    } finally {
      setIsGenerating(false)
    }
  }, [])

  const applyRecommendation = useCallback(async (rec: AIRecommendation) => {
    if (!rec.suggestedAction?.suggestedContent) {
      return { success: false }
    }

    try {
      const { suggestedAction } = rec
      const platform = suggestedAction.platform === "both" ? "instagram" : suggestedAction.platform
      
      let scheduledAt: string | undefined
      if (suggestedAction.suggestedTime) {
        const [hours, minutes] = suggestedAction.suggestedTime.split(":").map(Number)
        const scheduledDate = new Date()
        scheduledDate.setHours(hours, minutes, 0, 0)
        
        if (scheduledDate <= new Date()) {
          scheduledDate.setDate(scheduledDate.getDate() + 1)
        }
        scheduledAt = scheduledDate.toISOString()
      }

      const response = await csrfFetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform,
          content: suggestedAction.suggestedContent,
          scheduledAt,
        }),
      })

      if (!response.ok) {
        throw new Error("Error al crear el post")
      }

      const data = await response.json()
      return { success: true, postId: data.post?.id }
    } catch (err) {
      console.error("Error applying recommendation:", err)
      return { success: false }
    }
  }, [])

  return {
    analysis,
    isGenerating,
    error,
    generateRecommendations,
    applyRecommendation,
  }
}
