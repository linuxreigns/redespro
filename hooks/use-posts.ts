"use client"

import { useState, useEffect, useCallback } from "react"
import { csrfFetch } from "./use-csrf"

export interface Post {
  id: string
  platform: "instagram" | "facebook" | "both"
  content: string
  mediaUrls: string[] | null
  scheduledAt: string | null
  publishedAt: string | null
  status: "draft" | "scheduled" | "publishing" | "published" | "failed"
  instagramPostId: string | null
  facebookPostId: string | null
  errorMessage: string | null
  createdAt: string
  updatedAt: string
}

export function usePosts() {
  const [posts, setPosts] = useState<Post[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchPosts = useCallback(async () => {
    try {
      setIsLoading(true)
      const response = await fetch("/api/posts", { credentials: "include" })
      if (!response.ok) throw new Error("Error al cargar posts")
      const data = await response.json()
      setPosts(data.posts || [])
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchPosts()
  }, [fetchPosts])

  const createPost = async (postData: {
    platform: "instagram" | "facebook" | "both"
    content: string
    mediaUrls?: string[]
    scheduledAt?: string
  }) => {
    const response = await csrfFetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(postData),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || "Error al crear post")
    }

    const data = await response.json()
    setPosts((prev) => [...prev, data.post])
    return data.post
  }

  const updatePost = async (
    postId: string,
    postData: Partial<{
      content: string
      mediaUrls: string[]
      scheduledAt: string | null
      status: "draft" | "scheduled"
    }>
  ) => {
    const response = await csrfFetch(`/api/posts/${postId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(postData),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || "Error al actualizar post")
    }

    const data = await response.json()
    setPosts((prev) => prev.map((p) => (p.id === postId ? data.post : p)))
    return data.post
  }

  const deletePost = async (postId: string) => {
    const response = await csrfFetch(`/api/posts/${postId}`, {
      method: "DELETE",
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || "Error al eliminar post")
    }

    setPosts((prev) => prev.filter((p) => p.id !== postId))
  }

  const publishPost = async (postId: string) => {
    const response = await csrfFetch(`/api/posts/${postId}/publish`, {
      method: "POST",
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || "Error al publicar")
    }

    const data = await response.json()
    await fetchPosts()
    return data.result
  }

  return {
    posts,
    isLoading,
    error,
    refetch: fetchPosts,
    createPost,
    updatePost,
    deletePost,
    publishPost,
    draftPosts: posts.filter((p) => p.status === "draft"),
    scheduledPosts: posts.filter((p) => p.status === "scheduled"),
    publishedPosts: posts.filter((p) => p.status === "published"),
    failedPosts: posts.filter((p) => p.status === "failed"),
  }
}
