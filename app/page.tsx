"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useOnboarding } from "@/lib/onboarding-context"
import { useAuth } from "@/hooks/use-auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Image from "next/image"
import { Loader2, Sparkles, Calendar, BarChart3, ArrowRight } from "lucide-react"

export default function Home() {
  const router = useRouter()
  const { data } = useOnboarding()
  const { user, isLoading, isAuthenticated } = useAuth()

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      if (!data.onboardingCompleted) {
        router.push("/onboarding")
      } else {
        router.push("/dashboard")
      }
    }
  }, [isLoading, isAuthenticated, data.onboardingCompleted, router])

  const handleAuth = () => {
    router.push("/login")
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/5 via-background to-primary/10">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Cargando...</p>
        </div>
      </div>
    )
  }

  if (isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-primary/10">
      <header className="border-b bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Image src="/logo-redes-pro.png" alt="Redes Pro" width={40} height={40} className="h-10 w-10" />
            <span className="text-xl font-bold">Redes Pro</span>
          </div>
          <Button onClick={handleAuth} size="lg">
            Iniciar Sesión
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-16">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="mb-6 text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
            Gestiona tu Marketing en{" "}
            <span className="text-primary">Redes Sociales</span>
          </h1>
          <p className="mx-auto mb-10 max-w-2xl text-lg text-muted-foreground sm:text-xl">
            La plataforma SaaS diseñada para pequeñas empresas en LATAM.
            Planifica, programa y analiza tu contenido de Instagram y Facebook desde un solo lugar.
          </p>

          <Button onClick={handleAuth} size="lg" className="gap-2 text-lg px-8 py-6">
            Comenzar Ahora <ArrowRight className="h-5 w-5" />
          </Button>
        </div>

        <div className="mx-auto mt-20 grid max-w-5xl gap-6 md:grid-cols-3">
          <Card className="border-2 transition-all hover:border-primary/50 hover:shadow-lg">
            <CardHeader>
              <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Sparkles className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>Recomendaciones IA</CardTitle>
              <CardDescription>
                Obtén sugerencias inteligentes para mejorar tu contenido y engagement
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-2 transition-all hover:border-primary/50 hover:shadow-lg">
            <CardHeader>
              <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Calendar className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>Calendario Visual</CardTitle>
              <CardDescription>
                Planifica tus publicaciones con un calendario drag-and-drop intuitivo
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-2 transition-all hover:border-primary/50 hover:shadow-lg">
            <CardHeader>
              <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <BarChart3 className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>Reportes Detallados</CardTitle>
              <CardDescription>
                Analiza el rendimiento de tus redes con métricas claras y accionables
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        <div className="mt-16 text-center">
          <p className="text-sm text-muted-foreground">
            Optimizado para Instagram y Facebook en Panamá y toda Latinoamérica
          </p>
        </div>
      </main>
    </div>
  )
}
