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
      const res = await fetch("/api/user/media", { credentials: "include" })
      if (res.ok) {
        const data = await res.json()
        setFiles(data.files || [])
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
