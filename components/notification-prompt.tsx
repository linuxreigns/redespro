"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Bell, X } from "lucide-react"

export function NotificationPrompt() {
  const [show, setShow] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    if (typeof window === "undefined" || !("Notification" in window)) return

    const permission = Notification.permission
    if (permission !== "default") return

    try {
      const dismissed = localStorage.getItem("notification-prompt-dismissed")
      if (dismissed) return
    } catch {
      return
    }

    const timer = setTimeout(() => setShow(true), 5000)
    return () => clearTimeout(timer)
  }, [mounted])

  const requestPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return

    try {
      const result = await Notification.requestPermission()
      if (result === "granted") {
        new Notification("Redes Pro", {
          body: "Las notificaciones están activadas. Te avisaremos cuando tus posts se publiquen.",
          icon: "/icon-192.png",
        })
      }
    } catch (error) {
      console.error("Notification permission error:", error)
    }
    setShow(false)
  }

  const dismiss = () => {
    setShow(false)
    try {
      localStorage.setItem("notification-prompt-dismissed", "true")
    } catch {
      // localStorage not available
    }
  }

  if (!mounted || !show) return null

  return (
    <Card className="fixed bottom-4 right-4 z-50 w-80 shadow-lg border-primary/20 animate-in slide-in-from-bottom-4">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <Bell className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm">Activar notificaciones</p>
            <p className="text-xs text-muted-foreground mt-1">
              Recibe avisos cuando tus publicaciones se publiquen.
            </p>
            <div className="flex gap-2 mt-3">
              <Button size="sm" onClick={requestPermission}>
                Activar
              </Button>
              <Button size="sm" variant="ghost" onClick={dismiss}>
                Ahora no
              </Button>
            </div>
          </div>
          <button 
            onClick={dismiss} 
            className="text-muted-foreground hover:text-foreground shrink-0"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </CardContent>
    </Card>
  )
}
