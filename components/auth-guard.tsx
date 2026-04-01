"use client"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { useAuth } from "@/hooks/use-auth"
import { Loader2 } from "lucide-react"
import { TrialBanner } from "./trial-banner"
import { TrialExpiredModal } from "./trial-expired-modal"

interface AuthGuardProps {
  children: React.ReactNode
}

export function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { isLoading, isAuthenticated } = useAuth()
  const [hasBeenAuthenticated, setHasBeenAuthenticated] = useState(false)

  useEffect(() => {
    // If we were ever authenticated, don't redirect
    if (isAuthenticated) {
      setHasBeenAuthenticated(true)
    }
  }, [isAuthenticated])

  useEffect(() => {
    // Don't redirect during initial load
    if (isLoading) return
    
    // Don't redirect if we were authenticated in this session
    if (hasBeenAuthenticated) return
    
    // Don't redirect on login/register pages
    if (pathname === "/login" || pathname === "/registro") return

    // Only redirect if never authenticated and not loading
    if (!isAuthenticated) {
      router.push("/login")
    }
  }, [isLoading, isAuthenticated, hasBeenAuthenticated, pathname, router])

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Cargando...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated && !hasBeenAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Redirigiendo al inicio de sesión...</p>
        </div>
      </div>
    )
  }

  return (
    <>
      <TrialBanner />
      {children}
      <TrialExpiredModal />
    </>
  )
}
