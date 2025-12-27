"use client"

import { cn } from "@/lib/utils"
import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, TrendingDown, Minus, MessageCircle, Phone, FileText, Eye, ShoppingCart } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useOnboarding } from "@/lib/onboarding-context"

export default function DashboardPage() {
  const { data } = useOnboarding()

  const getKPIs = () => {
    const baseKPIs = [
      {
        title: data.businessProfile.objective === "mensajes" ? "Mensajes recibidos" : "Clics totales",
        value: data.businessProfile.objective === "mensajes" ? "127" : "89",
        change: data.businessProfile.objective === "mensajes" ? "+18%" : "+24%",
        trend: "up",
        icon: data.businessProfile.objective === "mensajes" ? MessageCircle : Eye,
      },
      {
        title: data.businessProfile.whatsappActive ? "Clics a WhatsApp" : "Mensajes directos",
        value: "89",
        change: "+24%",
        trend: "up",
        icon: data.businessProfile.whatsappActive ? Phone : MessageCircle,
      },
      {
        title: "Publicaciones activas",
        value: "12",
        change: "0%",
        trend: "stable",
        icon: FileText,
      },
    ]

    if (data.businessProfile.objective === "ventas") {
      baseKPIs[0] = {
        title: "Conversiones",
        value: "34",
        change: "+15%",
        trend: "up",
        icon: ShoppingCart,
      }
    } else if (data.businessProfile.objective === "visitas") {
      baseKPIs[0] = {
        title: "Visitas al perfil",
        value: "456",
        change: "+22%",
        trend: "up",
        icon: Eye,
      }
    }

    return baseKPIs
  }

  const kpis = getKPIs()

  const chartData = [
    { day: "Lun 9", mensajes: 8, clics: 6 },
    { day: "Mar 10", mensajes: 12, clics: 8 },
    { day: "Mié 11", mensajes: 7, clics: 5 },
    { day: "Jue 12", mensajes: 15, clics: 11 },
    { day: "Vie 13", mensajes: 18, clics: 13 },
    { day: "Sáb 14", mensajes: 22, clics: 16 },
    { day: "Dom 15", mensajes: 14, clics: 10 },
    { day: "Lun 16", mensajes: 10, clics: 7 },
    { day: "Mar 17", mensajes: 16, clics: 12 },
    { day: "Mié 18", mensajes: 19, clics: 14 },
    { day: "Jue 19", mensajes: 21, clics: 15 },
    { day: "Vie 20", mensajes: 25, clics: 18 },
    { day: "Sáb 21", mensajes: 28, clics: 21 },
    { day: "Dom 22", mensajes: 17, clics: 12 },
  ]

  const maxValue = Math.max(...chartData.map((d) => Math.max(d.mensajes, d.clics)))

  return (
    <AuthGuard>
      <AppLayout>
        <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-balance">Resumen general</h1>
          <p className="text-muted-foreground">Últimos 7 días de tu presencia en redes sociales</p>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          {kpis.map((kpi) => {
            const Icon = kpi.icon
            const TrendIcon = kpi.trend === "up" ? TrendingUp : kpi.trend === "down" ? TrendingDown : Minus

            return (
              <Card key={kpi.title}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">{kpi.title}</CardTitle>
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="text-3xl font-bold">{kpi.value}</div>
                      <div className="mt-1 flex items-center gap-1 text-xs">
                        <TrendIcon
                          className={cn(
                            "h-3 w-3",
                            kpi.trend === "up" && "text-success",
                            kpi.trend === "down" && "text-destructive",
                            kpi.trend === "stable" && "text-muted-foreground",
                          )}
                        />
                        <span
                          className={cn(
                            "font-medium",
                            kpi.trend === "up" && "text-success",
                            kpi.trend === "down" && "text-destructive",
                            kpi.trend === "stable" && "text-muted-foreground",
                          )}
                        >
                          {kpi.change}
                        </span>
                        <span className="text-muted-foreground">vs. semana pasada</span>
                      </div>
                    </div>
                    <Badge
                      variant={kpi.trend === "up" ? "default" : kpi.trend === "down" ? "destructive" : "secondary"}
                      className="text-xs"
                    >
                      {kpi.trend === "up" ? "Mejorando" : kpi.trend === "down" ? "Atención" : "Estable"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Comparación semanal (últimos 14 días)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-primary" />
                  <span>Mensajes</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-chart-2" />
                  <span>Clics a WhatsApp</span>
                </div>
              </div>

              <div className="h-64 w-full">
                <div className="flex h-full items-end justify-between gap-2">
                  {chartData.map((data, index) => (
                    <div key={index} className="flex flex-1 flex-col items-center gap-2">
                      <div className="flex w-full flex-1 items-end justify-center gap-1">
                        <div
                          className="w-full rounded-t bg-primary transition-all hover:opacity-80"
                          style={{
                            height: `${(data.mensajes / maxValue) * 100}%`,
                            minHeight: "4px",
                          }}
                        />
                        <div
                          className="w-full rounded-t bg-chart-2 transition-all hover:opacity-80"
                          style={{
                            height: `${(data.clics / maxValue) * 100}%`,
                            minHeight: "4px",
                          }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground">{data.day}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* AI Insight */}
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                <TrendingUp className="h-4 w-4 text-primary-foreground" />
              </div>
              <div className="flex-1">
                <CardTitle className="text-base">Hallazgo importante</CardTitle>
                <p className="mt-2 text-sm leading-relaxed text-foreground/90">
                  {data.businessProfile.objective === "mensajes" &&
                    "Los posts promocionales están generando más mensajes. Recomendamos aumentar este tipo de contenido esta semana para maximizar el engagement."}
                  {data.businessProfile.objective === "visitas" &&
                    "Los posts con fotos del negocio están aumentando las visitas al perfil. Considera compartir más contenido visual de tu ubicación."}
                  {data.businessProfile.objective === "ventas" &&
                    "Las promociones con descuentos limitados están convirtiendo mejor. Recomendamos agregar urgencia en los próximos posts."}
                </p>
              </div>
            </div>
          </CardHeader>
        </Card>
        </div>
      </AppLayout>
    </AuthGuard>
  )
}
