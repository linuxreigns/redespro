"use client";

import { useState, useCallback } from "react";
import { csrfFetch } from "./use-csrf";

export interface PerformanceInsight {
  type: "success" | "improvement" | "opportunity" | "warning";
  category: "engagement" | "reach" | "timing" | "content" | "audience" | "growth";
  title: string;
  description: string;
  impact: "high" | "medium" | "low";
  recommendation: string;
}

export interface PerformanceReport {
  summary: string;
  score: number;
  insights: PerformanceInsight[];
  patterns: {
    bestContentType: string;
    bestPostingTime: string;
    bestDayOfWeek: string;
    avgEngagementRate: number;
    growthRate: number;
  };
  recommendations: Array<{
    action: string;
    expectedImpact: string;
    priority: "high" | "medium" | "low";
  }>;
  topPerformers: any[];
  underperformers: any[];
}

interface UsePerformanceAnalystResult {
  report: PerformanceReport | null;
  isLoading: boolean;
  isAnalyzing: boolean;
  error: string | null;
  analyzePerformance: (days?: number) => Promise<PerformanceReport | null>;
  getQuickScore: () => Promise<ScoreResult | null>;
  clearReport: () => void;
}

interface ScoreResult {
  score: number;
  scoreLabel: string;
  engagementRate: number;
  growthRate: number;
}

export function usePerformanceAnalyst(): UsePerformanceAnalystResult {
  const [report, setReport] = useState<PerformanceReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyzePerformance = useCallback(async (days: number = 30): Promise<PerformanceReport | null> => {
    setIsAnalyzing(true);
    setError(null);

    try {
      const response = await csrfFetch("/api/agents/performance/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ days }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.message || "Error al analizar rendimiento");
      }

      const data = await response.json();
      setReport(data.report);
      return data.report;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Error desconocido";
      setError(errorMessage);
      console.error("Performance analysis error:", err);
      return null;
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  const getQuickScore = useCallback(async (): Promise<ScoreResult | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/agents/performance/quick-score", {
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.message || "Error al obtener score");
      }

      const data = await response.json();
      return data;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Error desconocido";
      setError(errorMessage);
      console.error("Quick score error:", err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearReport = useCallback(() => {
    setReport(null);
    setError(null);
  }, []);

  return {
    report,
    isLoading,
    isAnalyzing,
    error,
    analyzePerformance,
    getQuickScore,
    clearReport,
  };
}
