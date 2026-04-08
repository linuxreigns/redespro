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
  instagram?: Record<string, any> | null
  facebook?: Record<string, any> | null
}

interface UseAIRecommendationsResult {
  analysis: AnalysisResult | null
  isGenerating: boolean
  error: string | null
  generateRecommendations: (socialData: SocialData) => Promise<void>
  applyRecommendation: (rec: AIRecommendation) => Promise<{ success: boolean; postId?: string }>
}

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  const contentType = response.headers.get("content-type") || ""

  if (contentType.includes("application/json")) {
    const data = await response.json() as {
      error?: string
      message?: string
      details?: Array<{ field?: string; message?: string }>
    }

    const base = data.message || data.error
    if (base) {
      if (Array.isArray(data.details) && data.details.length > 0) {
        const detailText = data.details
          .map((d) => d.field ? `${d.field}: ${d.message || "inválido"}` : (d.message || "inválido"))
          .join(", ")
        return `${base} (${detailText})`
      }
      return base
    }
  } else {
    const text = (await response.text()).trim()
    if (text) return text
  }

  return `${fallback} (HTTP ${response.status})`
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
      // IMPORTANT: /api/ai/analyze-insights expects a compact schema:
      // instagram/facebook => { engagement, reach, impressions, followers }
      const instagramMetrics = socialData.instagram ? {
        engagement: Number(socialData.instagram.engagementRate || 0),
        reach: Number(socialData.instagram.reach || 0),
        impressions: Number(socialData.instagram.impressions || 0),
        followers: Number(socialData.instagram.followers || 0),
      } : null

      const facebookMetrics = socialData.facebook ? {
        engagement: Number(socialData.facebook.postEngagements || 0),
        reach: Number(socialData.facebook.pageReach || socialData.facebook.pageImpressions || 0),
        impressions: Number(socialData.facebook.pageImpressions || 0),
        followers: Number(socialData.facebook.pageFollowers || 0),
      } : null

      const onboardingData = typeof window !== "undefined"
        ? JSON.parse(localStorage.getItem("onboardingData") || "{}")
        : {}
      const profile = onboardingData?.businessProfile || {}
      const businessType =
        profile?.businessType ||
        onboardingData?.businessType ||
        "general"
      const businessDescription =
        profile?.businessDescription ||
        onboardingData?.businessDescription ||
        "Negocio local enfocado en crecer en redes sociales."
      const goalsValue = Array.isArray(profile?.goals)
        ? profile.goals.join(", ")
        : (profile?.objective || onboardingData?.objective || "")
      const city = profile?.city || onboardingData?.city || undefined

      const response = await csrfFetch("/api/ai/analyze-insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instagram: instagramMetrics,
          facebook: facebookMetrics,
          businessType,
          businessDescription,
          goals: goalsValue || undefined,
          city,
        }),
      })

      if (!response.ok) {
        const message = await readErrorMessage(response, "Error al generar recomendaciones")
        throw new Error(message)
      }

      const data = await response.json()
      setAnalysis(data)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Error al generar recomendaciones";
      setError(errorMessage);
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
