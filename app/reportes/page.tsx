"use client"

import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { TrendingUp, TrendingDown, Lightbulb, Target } from "lucide-react"

const weeklyData = [
  { metric: "Mensajes recibidos", current: 127, previous: 108, change: 18 },
  { metric: "Clics a WhatsApp", current: 89, previous: 72, change: 24 },
  { metric: "Alcance total", current: 3420, previous: 2890, change: 18 },
  { metric: "Engagement rate", current: 4.2, previous: 3.6, change: 17, unit: "%" },
]

export default function ReportesPage() {
  return (
    <AuthGuard>
      <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-balance">Reportes</h1>
          <p className="text-muted-foreground">Resumen semanal de tu desempeño</p>
        </div>

        {/* Period Selector */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">Período:</span>
              <Badge variant="default">Esta semana</Badge>
              <Badge variant="outline">Semana pasada</Badge>
              <Badge variant="outline">Este mes</Badge>
              <Badge variant="outline">Mes pasado</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Weekly Metrics */}
        <Card>
          <CardHeader>
            <CardTitle>Métricas semanales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {weeklyData.map((item, index) => (
                <div key={index} className="flex items-center justify-between rounded-lg border p-4">
                  <div className="flex-1">
                    <p className="font-medium">{item.metric}</p>
                    <p className="text-2xl font-bold">
                      {item.current}
                      {item.unit}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1">
                      {item.change > 0 ? (
                        <TrendingUp className="h-4 w-4 text-success" />
                      ) : (
                        <TrendingDown className="h-4 w-4 text-destructive" />
                      )}
                      <span className={cn("font-semibold", item.change > 0 ? "text-success" : "text-destructive")}>
                        {item.change > 0 ? "+" : ""}
                        {item.change}%
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">vs. semana anterior</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* What Worked */}
        <Card className="border-success/20 bg-success/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-success" />
              Qué funcionó
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm leading-relaxed">
              <li className="flex gap-2">
                <span className="text-success">•</span>
                <span>
                  Posts promocionales generaron <strong>65% más mensajes</strong> que el contenido informativo
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-success">•</span>
                <span>
                  Publicar entre <strong>7-9 PM</strong> aumentó el engagement en 40%
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-success">•</span>
                <span>
                  Stories de Instagram tuvieron <strong>mejor alcance</strong> que posts regulares
                </span>
              </li>
            </ul>
          </CardContent>
        </Card>

        {/* What Didn't Work */}
        <Card className="border-warning/20 bg-warning/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingDown className="h-5 w-5 text-warning" />
              Qué no funcionó
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm leading-relaxed">
              <li className="flex gap-2">
                <span className="text-warning">•</span>
                <span>
                  Posts publicados en la mañana tuvieron <strong>50% menos alcance</strong>
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-warning">•</span>
                <span>
                  Contenido muy largo (más de 3 párrafos) generó <strong>menos engagement</strong>
                </span>
              </li>
            </ul>
          </CardContent>
        </Card>

        {/* Next Steps */}
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              Qué haremos ahora
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex gap-3">
                <Lightbulb className="h-5 w-5 text-primary" />
                <div className="flex-1">
                  <p className="font-medium">Plan para la próxima semana</p>
                  <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                    Aumentaremos la frecuencia de posts promocionales a 3 por semana, todos programados entre 7-9 PM.
                    También incorporaremos más stories de Instagram para mantener la presencia activa.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Conclusion */}
        <Card>
          <CardContent className="p-6">
            <div className="rounded-lg bg-muted/50 p-4">
              <p className="font-medium">Conclusión semanal</p>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                Esta semana mostró un <strong>crecimiento del 18% en mensajes recibidos</strong> y un{" "}
                <strong>24% más de clics a WhatsApp</strong>. El contenido promocional y el horario optimizado son los
                principales factores de éxito. Continuaremos con esta estrategia y ajustaremos según los resultados.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
      </AppLayout>
    </AuthGuard>
  )
}

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ")
}
