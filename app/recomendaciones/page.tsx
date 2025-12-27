"use client"

import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Sparkles, TrendingUp, Clock, Target } from "lucide-react"
import { useState } from "react"
import { useToast } from "@/hooks/use-toast"

const recommendations = [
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

  const handleApply = (index: number) => {
    setAppliedRecommendations([...appliedRecommendations, index])
    toast({
      title: "Acción aplicada",
      description: "La recomendación se ha aplicado exitosamente a tu plan.",
    })
  }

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
            Estas recomendaciones se basan en el análisis automático de tus últimas 30 publicaciones y el comportamiento
            de tus seguidores.
          </p>
        </div>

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
                  Nuestro sistema analiza continuamente tus publicaciones, el engagement de tus seguidores, y las
                  tendencias de tu industria. Cada recomendación está diseñada para mejorar al menos un indicador clave
                  de tu negocio.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      </AppLayout>
    </AuthGuard>
  )
}
