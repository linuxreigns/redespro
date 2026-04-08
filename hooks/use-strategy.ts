"use client";

import { useState, useEffect, useCallback } from "react";
import { csrfFetch } from "./use-csrf";

export interface StrategyPillar {
  id: string;
  name: string;
  description: string;
  targetPercentage: number;
  contentTypes: string[];
  topics: string[];
  examples: string[];
}

export interface BestPostingTimes {
  days: string[];
  hours: number[];
  timezone: string;
  reasoning?: string;
}

export interface HashtagStrategy {
  brandedHashtags: string[];
  industryHashtags: string[];
  locationHashtags: string[];
  maxPerPost: number;
  strategy: "mixed" | "focused" | "minimal";
}

export interface Strategy {
  id: string;
  pillars: StrategyPillar[];
  postingFrequency: number;
  bestPostingTimes: BestPostingTimes;
  toneGuidelines: string;
  visualGuidelines: string;
  hashtagStrategy: HashtagStrategy;
  status: "draft" | "active" | "archived";
  version: number;
  generatedAt: string;
  expiresAt?: string;
}

export interface BusinessProfile {
  id: string;
  businessName: string;
  businessType: string;
  businessDescription: string;
  city: string;
  country?: string;
  brandTone?: string;
  ctaPreference?: string;
}

interface UseStrategyResult {
  strategy: Strategy | null;
  profile: BusinessProfile | null;
  isLoading: boolean;
  error: string | null;
  hasActiveStrategy: boolean;
  generateStrategy: (data: GenerateStrategyInput) => Promise<void>;
  refreshStrategy: () => Promise<void>;
}

interface GenerateStrategyInput {
  businessName: string;
  businessType: string;
  businessDescription: string;
  city: string;
  country?: string;
  targetAudience?: string;
  brandTone?: string;
  goals?: string[];
  replaceCurrent?: boolean;
}

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    const errorData = await response.json() as {
      error?: string;
      message?: string;
      details?: Array<{ field?: string; message?: string }>;
    };

    const baseMessage = errorData.message || errorData.error;
    if (baseMessage) {
      if (Array.isArray(errorData.details) && errorData.details.length > 0) {
        const detailText = errorData.details
          .map((detail) => detail.field ? `${detail.field}: ${detail.message || "inválido"}` : (detail.message || "inválido"))
          .join(", ");
        return `${baseMessage} (${detailText})`;
      }
      return baseMessage;
    }
  } else {
    const text = (await response.text()).trim();
    if (text) return text;
  }

  return `${fallback} (HTTP ${response.status})`;
}

export function useStrategy(): UseStrategyResult {
  const [strategy, setStrategy] = useState<Strategy | null>(null);
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStrategy = useCallback(async () => {
    try {
      const response = await fetch("/api/agents/strategy/current", {
        credentials: "include",
      });

      if (response.status === 404) {
        setStrategy(null);
        return;
      }

      if (response.status === 410) {
        // Estrategia expirada
        setStrategy(null);
        return;
      }

      if (response.status === 409) {
        // Estrategia desalineada con el perfil activo (se archivó automáticamente)
        setStrategy(null);
        const data = await response.json().catch(() => null) as { message?: string } | null;
        if (data?.message) {
          setError(data.message);
        }
        return;
      }

      if (!response.ok) {
        throw new Error(`Error ${response.status}`);
      }

      const data = await response.json();
      setStrategy(data.strategy);
    } catch (err) {
      console.error("Error fetching strategy:", err);
      setStrategy(null);
    }
  }, []);

  const fetchProfile = useCallback(async () => {
    try {
      const response = await fetch("/api/business/profile", {
        credentials: "include",
      });

      if (response.status === 404) {
        setProfile(null);
        return;
      }

      if (!response.ok) {
        throw new Error(`Error ${response.status}`);
      }

      const data = await response.json();
      setProfile(data.profile);
    } catch (err) {
      console.error("Error fetching profile:", err);
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    Promise.all([fetchStrategy(), fetchProfile()]).finally(() => {
      setIsLoading(false);
    });
  }, [fetchStrategy, fetchProfile]);

  const generateStrategy = async (input: GenerateStrategyInput) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await csrfFetch("/api/agents/strategist/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...input,
          replaceCurrent: input.replaceCurrent ?? true,
        }),
      });

      if (!response.ok) {
        const message = await readErrorMessage(response, "Error al generar estrategia");
        console.error("[useStrategy] Strategy generation failed:", message);
        console.error("[useStrategy] Response status:", response.status);
        throw new Error(message);
      }

      // El endpoint de generación responde un payload resumido (strategyId),
      // así que refrescamos desde /current para tener la estrategia completa
      // con id/status/version/fechas y mantener consistente el estado del hook.
      await Promise.all([fetchStrategy(), fetchProfile()]);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Error desconocido";
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const refreshStrategy = async () => {
    await Promise.all([fetchStrategy(), fetchProfile()]);
  };

  return {
    strategy,
    profile,
    isLoading,
    error,
    hasActiveStrategy: !!strategy && strategy.status === "active",
    generateStrategy,
    refreshStrategy,
  };
}
