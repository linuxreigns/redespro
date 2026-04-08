import { useState, useEffect, useCallback } from "react"

interface UserMedia {
  name: string
  url: string
  size: number
  contentType: string
  updatedAt: string
}

export function useUserMedia() {
  const [files, setFiles] = useState<UserMedia[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchMedia = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/media-library?sortBy=createdAt&sortOrder=desc", {
        credentials: "include",
        cache: "no-store",
      })
      if (res.ok) {
        const data = await res.json()
        const mapped = Array.isArray(data.files)
          ? data.files.map((file: any) => ({
              name: file.originalName || file.fileName || "archivo",
              url: file.fileUrl,
              size: file.fileSize || 0,
              contentType: file.mimeType || file.fileType || "",
              updatedAt: file.updatedAt || file.createdAt || new Date().toISOString(),
            }))
          : []
        setFiles(mapped)
      } else {
        setError("Error al cargar imágenes")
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

  return { files, loading, error, refetch: fetchMedia }
}
