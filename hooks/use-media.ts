"use client"

import { useState, useEffect, useCallback } from "react"
import { csrfFetch, getCsrfToken } from "./use-csrf"

interface MediaFile {
  id: string
  url: string
  name: string
  type: string
  size?: number
  createdAt?: string
}

export function useMedia() {
  const [media, setMedia] = useState<MediaFile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchMedia = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/media", { credentials: "include" })
      if (response.ok) {
        const data = await response.json()
        setMedia(data.media || [])
      } else {
        setError("Error al cargar medios")
      }
    } catch (err) {
      setError("Error de conexión")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchMedia()
  }, [fetchMedia])

  const addMedia = async (file: { url: string; name: string; type: string; size?: number }) => {
    try {
      const response = await csrfFetch("/api/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(file),
      })
      
      if (response.ok) {
        const data = await response.json()
        setMedia(prev => [data.media, ...prev])
        return data.media
      }
      return null
    } catch (err) {
      console.error("Error adding media:", err)
      return null
    }
  }

  const removeMedia = async (id: string) => {
    try {
      const response = await csrfFetch(`/api/media/${id}`, {
        method: "DELETE",
      })
      
      if (response.ok) {
        setMedia(prev => prev.filter(m => m.id !== id))
        return true
      }
      return false
    } catch (err) {
      console.error("Error removing media:", err)
      return false
    }
  }

  return {
    media,
    loading,
    error,
    addMedia,
    removeMedia,
    refresh: fetchMedia,
  }
}
