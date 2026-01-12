"use client"

import { useState, useEffect, useCallback } from "react"
import { csrfFetch } from "./use-csrf"

interface InstagramHistoryPoint {
  date: string
  followers: number
  reach: number
  impressions: number
  profileViews: number
  websiteClicks: number
  engagementRate: number
  totalLikes: number
  totalComments: number
}

interface FacebookHistoryPoint {
  date: string
  pageFollowers: number
  pageImpressions: number
  postEngagements: number
  websiteClicks: number
  videoViews: number
}

interface Trends {
  followersGrowth: number
  reachGrowth: number
  engagementGrowth: number
  websiteClicksGrowth: number
}

interface HistoricalMetrics {
  instagram: InstagramHistoryPoint[]
  facebook: FacebookHistoryPoint[]
  trends: Trends
}

export function useMetricsHistory(days: number = 30) {
  const [history, setHistory] = useState<HistoricalMetrics | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const fetchHistory = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/social/history?days=${days}`)
      if (!response.ok) {
        throw new Error("Error al cargar histórico")
      }
      const data = await response.json()
      setHistory(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido")
    } finally {
      setIsLoading(false)
    }
  }, [days])

  const saveSnapshot = useCallback(async () => {
    setIsSaving(true)
    try {
      const response = await csrfFetch("/api/social/snapshot", {
        method: "POST",
      })
      if (!response.ok) {
        throw new Error("Error al guardar snapshot")
      }
      const result = await response.json()
      if (result.saved) {
        await fetchHistory()
      }
      return result
    } catch (err) {
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [fetchHistory])

  useEffect(() => {
    fetchHistory()
  }, [fetchHistory])

  return {
    history,
    isLoading,
    error,
    isSaving,
    refetch: fetchHistory,
    saveSnapshot,
  }
}

export type { HistoricalMetrics, InstagramHistoryPoint, FacebookHistoryPoint, Trends }
