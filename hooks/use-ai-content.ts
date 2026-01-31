"use client";

import { useState } from "react";
import { csrfFetch } from "./use-csrf";

interface ContentGenerationRequest {
  businessType: string;
  businessDescription: string;
  objective: string;
  tone: string;
  industry?: string;
  contentType: "caption" | "post" | "story";
  includeHashtags?: boolean;
  includeEmojis?: boolean;
  fileNames?: string[];
  city?: string;
}

interface UseAIContentResult {
  content: string | null;
  loading: boolean;
  error: string | null;
  generateContent: (request: ContentGenerationRequest) => Promise<void>;
  clearContent: () => void;
}

export function useAIContent(): UseAIContentResult {
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateContent = async (request: ContentGenerationRequest) => {
    setLoading(true);
    setError(null);
    setContent(null);

    try {
      const response = await csrfFetch("/api/ai/generate-content", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate content");
      }

      const data = await response.json();
      setContent(data.content);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Unknown error";
      setError(errorMessage);
      console.error("Content generation error:", err);
    } finally {
      setLoading(false);
    }
  };

  const clearContent = () => {
    setContent(null);
    setError(null);
  };

  return {
    content,
    loading,
    error,
    generateContent,
    clearContent,
  };
}
