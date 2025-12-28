"use client";

import { useState, useEffect, useCallback } from "react";

let csrfToken: string | null = null;

export function useCsrf() {
  const [token, setToken] = useState<string | null>(csrfToken);
  const [loading, setLoading] = useState(!csrfToken);

  const fetchToken = useCallback(async () => {
    try {
      const response = await fetch("/api/csrf-token", {
        credentials: "include",
      });
      if (response.ok) {
        const data = await response.json();
        csrfToken = data.csrfToken;
        setToken(data.csrfToken);
      }
    } catch (error) {
      console.error("Error fetching CSRF token:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!csrfToken) {
      fetchToken();
    }
  }, [fetchToken]);

  return { csrfToken: token, loading, refreshToken: fetchToken };
}

export function getCsrfToken(): string | null {
  return csrfToken;
}

export async function csrfFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  if (!csrfToken) {
    try {
      const response = await fetch("/api/csrf-token", {
        credentials: "include",
      });
      if (response.ok) {
        const data = await response.json();
        csrfToken = data.csrfToken;
      }
    } catch (error) {
      console.error("Error fetching CSRF token:", error);
    }
  }

  const headers = new Headers(options.headers);
  if (csrfToken) {
    headers.set("X-CSRF-Token", csrfToken);
  }

  return fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });
}
