"use client";

import { useState, useCallback } from "react";
import { csrfFetch } from "./use-csrf";

export interface OptimizationRecommendation {
  id: string;
  category: "strategy" | "timing" | "content" | "frequency" | "hashtags" | "visual";
  priority: "high" | "medium" | "low";
  title: string;
  description: string;
  currentApproach: string;
  recommendedChange: string;
  expectedImpact: string;
  confidence: number;
}

export interface StrategyAdjustment {
  pillarAdjustments: Array<{
    pillarId: string;
    pillarName: string;
    currentPercentage: number;
    recommendedPercentage: number;
    reason: string;
  }>;
  frequencyAdjustment?: {
    current: number;
    recommended: number;
    reason: string;
  };
  timingAdjustment?: {
    currentDays: string[];
    currentHours: number[];
    recommendedDays: string[];
    recommendedHours: number[];
    reason: string;
  };
}

export interface OptimizationReport {
  summary: string;
  score: number;
  recommendations: OptimizationRecommendation[];
  strategyAdjustment?: StrategyAdjustment;
  quickWins: OptimizationRecommendation[];
  longTermChanges: OptimizationRecommendation[];
  shouldRegenerateStrategy: boolean;
}

interface UseOptimizerResult {
  optimization: OptimizationReport | null;
  isLoading: boolean;
  isOptimizing: boolean;
  error: string | null;
  analyzeOptimization: (days?: number) => Promise<OptimizationReport | null>;
  applyOptimization: () => Promise<{ success: boolean; newStrategyId?: string }>;
  checkStatus: () => Promise<OptimizerStatus | null>;
  clearOptimization: () => void;
}

interface OptimizerStatus {
  learningsCount: number;
  hasActiveStrategy: boolean;
  canOptimize: boolean;
  lastOptimizationAt: string | null;
}

export function useOptimizer(): UseOptimizerResult {
  const [optimization, setOptimization] = useState<OptimizationReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyzeOptimization = useCallback(async (days: number = 30): Promise<OptimizationReport | null> => {
    setIsOptimizing(true);
    setError(null);

    try {
      const response = await csrfFetch("/api/agents/optimizer/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ days }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.message || "Error al optimizar");
      }

      const data = await response.json();
      setOptimization(data.optimization);
      return data.optimization;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Error desconocido";
      setError(errorMessage);
      console.error("Optimization error:", err);
      return null;
    } finally {
      setIsOptimizing(false);
    }
  }, []);

  const applyOptimization = useCallback(async (): Promise<{ success: boolean; newStrategyId?: string }> => {
    if (!optimization) {
      return { success: false };
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await csrfFetch("/api/agents/optimizer/apply", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ optimizationReport: optimization }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.message || "Error al aplicar optimización");
      }

      const data = await response.json();
      return {
        success: data.success,
        newStrategyId: data.newStrategyId,
      };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Error desconocido";
      setError(errorMessage);
      console.error("Apply optimization error:", err);
      return { success: false };
    } finally {
      setIsLoading(false);
    }
  }, [optimization]);

  const checkStatus = useCallback(async (): Promise<OptimizerStatus | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/agents/optimizer/status", {
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.message || "Error al verificar estado");
      }

      const data = await response.json();
      return data.status;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Error desconocido";
      setError(errorMessage);
      console.error("Check status error:", err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearOptimization = useCallback(() => {
    setOptimization(null);
    setError(null);
  }, []);

  return {
    optimization,
    isLoading,
    isOptimizing,
    error,
    analyzeOptimization,
    applyOptimization,
    checkStatus,
    clearOptimization,
  };
}
