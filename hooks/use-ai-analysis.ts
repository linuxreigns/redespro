"use client"

import { useState, useCallback } from "react"
import { csrfFetch } from "./use-csrf"

interface AIRecommendation {
  title: string
  description: string
  priority: "alta" | "media" | "baja"
  category: "engagement" | "reach" | "website" | "content" | "timing" | "stories"
  actionItems: string[]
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

interface AnalysisRequest {
  instagram: Record<string, unknown> | null
  facebook: Record<string, unknown> | null
  businessType?: string
  businessDescription?: string
  goals?: string[]
  city?: string
}

export function useAIAnalysis() {
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const analyzeInsights = useCallback(async (request: AnalysisRequest) => {
    setIsAnalyzing(true)
    setError(null)

    try {
      const response = await csrfFetch("/api/ai/analyze-insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Error al analizar métricas")
      }

      const result = await response.json()
      setAnalysis(result)
      return result
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error desconocido"
      setError(message)
      throw err
    } finally {
      setIsAnalyzing(false)
    }
  }, [])

  const clearAnalysis = useCallback(() => {
    setAnalysis(null)
    setError(null)
  }, [])

  return {
    analysis,
    isAnalyzing,
    error,
    analyzeInsights,
    clearAnalysis,
  }
}

export type { AIRecommendation, AnalysisResult }
