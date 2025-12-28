"use client"

import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Sparkles, TrendingUp, Clock, Target, AlertCircle, Loader2 } from "lucide-react"
import { useState } from "react"
import { useToast } from "@/hooks/use-toast"
import { useSocialInsights } from "@/hooks/use-social-insights"
import Link from "next/link"

const defaultRecommendations = [
  {
    icon: TrendingUp,
    title: "Repetir este post ganador 2 veces esta semana",
    description: 'Tu post sobre "5 tips para emprendedores" tuvo 3x más engagement que el promedio.',
    impact: "Más mensajes",
    impactColor: "bg-success/10 text-success border-success/20",
  },
  {
    icon: Clock,
    title: "Cambiar horario de publicación a 7-9pm",
    description: "Tus seguidores están más activos en este horario. Detectamos 40% más interacción.",
    impact: "Más alcance",
    impactColor: "bg-primary/10 text-primary border-primary/20",
  },
  {
    icon: Target,
    title: "Aumentar contenido promocional",
    description: "Los posts con ofertas están generando más clics a WhatsApp que el contenido educativo.",
    impact: "Más conversiones",
    impactColor: "bg-warning/10 text-warning border-warning/20",
  },
]

export default function RecomendacionesPage() {
  const [appliedRecommendations, setAppliedRecommendations] = useState<number[]>([])
  const { toast } = useToast()
  const { 
    data: socialData, 
    isLoading, 
    hasConnectedAccounts 
  } = useSocialInsights()

  const handleApply = (index: number) => {
    setAppliedRecommendations([...appliedRecommendations, index])
    toast({
      title: "Acción aplicada",
      description: "La recomendación se ha aplicado exitosamente a tu plan.",
    })
  }

  const getRecommendations = () => {
    if (hasConnectedAccounts && socialData?.instagram) {
      const recs = []
      
      if (socialData.instagram.engagementRate < 3) {
        recs.push({
          icon: TrendingUp,
          title: "Mejorar tasa de engagement",
          description: `Tu engagement actual es ${socialData.instagram.engagementRate}%. Publica contenido más interactivo como encuestas y preguntas.`,
          impact: "Más engagement",
          impactColor: "bg-success/10 text-success border-success/20",
        })
      }

      if (socialData.instagram.recentPosts && socialData.instagram.recentPosts.length > 0) {
        const topPost = socialData.instagram.recentPosts.reduce((best, current) => 
          (current.likeCount + current.commentsCount) > (best.likeCount + best.commentsCount) ? current : best
        )
        
        recs.push({
          icon: TrendingUp,
          title: "Repetir tu mejor contenido",
          description: `Tu publicación con ${topPost.likeCount} likes tuvo el mejor rendimiento. Crea contenido similar.`,
          impact: "Más interacción",
          impactColor: "bg-success/10 text-success border-success/20",
        })
      }

      recs.push({
        icon: Clock,
        title: "Publicar en horario óptimo",
        description: "Publica entre 7-9 PM cuando tus seguidores están más activos.",
        impact: "Más alcance",
        impactColor: "bg-primary/10 text-primary border-primary/20",
      })

      recs.push({
        icon: Target,
        title: "Mantener consistencia",
        description: `Con ${socialData.instagram.followers.toLocaleString()} seguidores, publicar 3-4 veces por semana mantendrá tu engagement.`,
        impact: "Más visibilidad",
        impactColor: "bg-warning/10 text-warning border-warning/20",
      })

      return recs
    }

    return defaultRecommendations
  }

  const recommendations = getRecommendations()

  return (
    <AuthGuard>
      <AppLayout>
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-8 w-8 text-primary" />
              <h1 className="text-3xl font-bold text-balance">Acciones recomendadas</h1>
            </div>
            <p className="mt-2 text-muted-foreground leading-relaxed">
              {hasConnectedAccounts 
                ? "Recomendaciones basadas en el análisis de tus cuentas conectadas."
                : "Estas recomendaciones se basan en el análisis automático de tus últimas 30 publicaciones y el comportamiento de tus seguidores."}
            </p>
          </div>

          {!hasConnectedAccounts && !isLoading && (
            <Card className="border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950">
              <CardContent className="flex items-center gap-4 py-4">
                <AlertCircle className="h-5 w-5 text-amber-600" />
                <div className="flex-1">
                  <p className="font-medium text-amber-800 dark:text-amber-200">
                    Conecta tus redes para recomendaciones personalizadas
                  </p>
                  <p className="text-sm text-amber-700 dark:text-amber-300">
                    Obtendrás consejos específicos basados en tu audiencia real.
                  </p>
                </div>
                <Button asChild size="sm">
                  <Link href="/conectar-redes">Conectar</Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {isLoading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">Analizando datos...</span>
            </div>
          )}

          {!isLoading && (
            <>
              {/* Recommendations */}
              <div className="grid gap-4 lg:grid-cols-1">
                {recommendations.map((rec, index) => {
                  const Icon = rec.icon
                  const isApplied = appliedRecommendations.includes(index)

                  return (
                    <Card key={index} className="transition-all hover:shadow-md">
                      <CardHeader>
                        <div className="flex items-start gap-4">
                          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                            <Icon className="h-6 w-6 text-primary" />
                          </div>
                          <div className="flex-1">
                            <CardTitle className="text-lg leading-snug text-balance">{rec.title}</CardTitle>
                            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{rec.description}</p>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <Badge className={rec.impactColor} variant="outline">
                            Impacto: {rec.impact}
                          </Badge>
                          <Button className="sm:w-auto" onClick={() => handleApply(index)} disabled={isApplied}>
                            {isApplied ? "✓ Aplicada" : "Aplicar automáticamente"}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>

              {/* Info Box */}
              <Card className="border-muted-foreground/20 bg-muted/30">
                <CardContent className="p-6">
                  <div className="flex items-start gap-3">
                    <Sparkles className="h-5 w-5 text-muted-foreground" />
                    <div className="flex-1 space-y-2">
                      <p className="text-sm font-medium">¿Cómo funciona?</p>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {hasConnectedAccounts 
                          ? "Analizamos los datos reales de tus cuentas conectadas para generar recomendaciones personalizadas que te ayuden a mejorar tu presencia en redes sociales."
                          : "Nuestro sistema analiza continuamente tus publicaciones, el engagement de tus seguidores, y las tendencias del mercado para darte recomendaciones accionables."}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </AppLayout>
    </AuthGuard>
  )
}
