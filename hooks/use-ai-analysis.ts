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
        const message = await readErrorMessage(response, "Error al analizar métricas")
        throw new Error(message)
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
