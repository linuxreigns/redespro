"use client";

import { useState, useCallback } from "react";
import { csrfFetch } from "./use-csrf";

export interface ContentIdea {
  id: string;
  pillarId: string;
  pillarName: string;
  title: string;
  description: string;
  contentType: "reel" | "carousel" | "image" | "story";
  caption: string;
  hashtags: string[];
  suggestedDay: string;
  suggestedHour: number;
  visualIdea: string;
  cta: string;
}

export interface ContentPlan {
  ideas: ContentIdea[];
  strategyId: string;
  generatedAt: string;
  weekStart: string;
  weekEnd: string;
  count: number;
}

interface UseContentPlannerResult {
  plan: ContentPlan | null;
  suggestions: any[];
  isLoading: boolean;
  isGenerating: boolean;
  error: string | null;
  generatePlan: (options: GeneratePlanOptions) => Promise<ContentPlan | null>;
  fillEmptyDays: (emptyDays: EmptyDay[]) => Promise<ContentIdea[] | null>;
  getSuggestions: () => Promise<void>;
  clearPlan: () => void;
}

interface GeneratePlanOptions {
  count?: number;
  pillarId?: string;
  contentType?: "reel" | "carousel" | "image" | "story";
  weekStart?: string;
}

interface EmptyDay {
  date: string;
  dayOfWeek: string;
}

export function useContentPlanner(): UseContentPlannerResult {
  const [plan, setPlan] = useState<ContentPlan | null>(null);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generatePlan = useCallback(async (options: GeneratePlanOptions): Promise<ContentPlan | null> => {
    setIsGenerating(true);
    setError(null);

    try {
      const response = await csrfFetch("/api/agents/content-planner/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(options),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.message || "Error al generar contenido");
      }

      const data = await response.json();
      setPlan(data.plan);
      return data.plan;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Error desconocido";
      setError(errorMessage);
      console.error("Content plan generation error:", err);
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const fillEmptyDays = useCallback(async (emptyDays: EmptyDay[]): Promise<ContentIdea[] | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await csrfFetch("/api/agents/content-planner/fill-empty-days", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ emptyDays }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.message || "Error al completar días");
      }

      const data = await response.json();
      return data.ideas;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Error desconocido";
      setError(errorMessage);
      console.error("Fill empty days error:", err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getSuggestions = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/agents/content-planner/suggestions", {
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.message || "Error al obtener sugerencias");
      }

      const data = await response.json();
      setSuggestions(data.suggestions || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Error desconocido";
      setError(errorMessage);
      console.error("Get suggestions error:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearPlan = useCallback(() => {
    setPlan(null);
    setError(null);
  }, []);

  return {
    plan,
    suggestions,
    isLoading,
    isGenerating,
    error,
    generatePlan,
    fillEmptyDays,
    getSuggestions,
    clearPlan,
  };
}
