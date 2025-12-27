"use client"

import { useEffect } from "react"

export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((registration) => {
          console.log("[v0] Service Worker registrado exitosamente:", registration)
        })
        .catch((error) => {
          console.log("[v0] Error al registrar Service Worker:", error)
        })
    }
  }, [])

  return null
}
