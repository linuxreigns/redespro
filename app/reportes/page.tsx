"use client"


import { cn } from "@/lib/utils"
import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TrendingUp, TrendingDown, Lightbulb, Target, RefreshCw, AlertCircle, Loader2 } from "lucide-react"
import { useSocialInsights } from "@/hooks/use-social-insights"
import { usePosts } from "@/hooks/use-posts"
import Link from "next/link"
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from "recharts"
import type { TooltipProps } from "recharts"
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent"

// Force dynamic rendering (requires providers)
export const dynamic = 'force-dynamic';


const demoWeeklyData = [
  { metric: "Mensajes recibidos", current: 127, previous: 108, change: 18 },
  { metric: "Clics a WhatsApp", current: 89, previous: 72, change: 24 },
  { metric: "Alcance total", current: 3420, previous: 2890, change: 18 },
  { metric: "Engagement rate", current: 4.2, previous: 3.6, change: 17, unit: "%" },
]

const demoChartData = [
  { day: "Lun", engagement: 120, reach: 2400 },
  { day: "Mar", engagement: 150, reach: 2800 },
  { day: "Mié", engagement: 180, reach: 3200 },
  { day: "Jue", engagement: 140, reach: 2600 },
  { day: "Vie", engagement: 200, reach: 3800 },
  { day: "Sáb", engagement: 250, reach: 4200 },
  { day: "Dom", engagement: 220, reach: 3900 },
]

export default function ReportesPage() {
  const { 
    data: socialData, 
    isLoading, 
    refetch, 
    totalFollowers, 
    totalEngagement,
    hasConnectedAccounts 
  } = useSocialInsights()

  const { posts, publishedPosts } = usePosts()

  const getWeeklyData = () => {
    if (hasConnectedAccounts && socialData) {
      const data = []
      
      if (socialData.instagram) {
        data.push(
          { metric: "Seguidores Instagram", current: socialData.instagram.followers, previous: 0, change: 0 },
          { metric: "Alcance Instagram", current: socialData.instagram.reach, previous: 0, change: 0 },
          { metric: "Engagement rate", current: socialData.instagram.engagementRate, previous: 0, change: 0, unit: "%" }
        )
      }
      
      if (socialData.facebook) {
        data.push(
          { metric: "Seguidores Facebook", current: socialData.facebook.pageFollowers, previous: 0, change: 0 },
          { metric: "Me gusta página", current: socialData.facebook.pageLikes, previous: 0, change: 0 }
        )
      }

      return data.length > 0 ? data : demoWeeklyData
    }
    
    return demoWeeklyData
  }

  const getChartData = () => {
    if (hasConnectedAccounts && socialData?.instagram?.recentPosts && socialData.instagram.recentPosts.length > 0) {
      return socialData.instagram.recentPosts.slice(0, 7).map((post, index) => ({
        day: `Post ${index + 1}`,
        engagement: post.likeCount + post.commentsCount,
        reach: socialData.instagram!.reach > 0 ? Math.round(socialData.instagram!.reach / 7) : post.likeCount * 5,
      }))
    }
    return demoChartData
  }

  const getPlatformData = () => {
    const data = []
    if (socialData?.instagram) {
      data.push({ name: "Instagram", value: socialData.instagram.followers, color: "#ec4899" })
    }
    if (socialData?.facebook) {
      data.push({ name: "Facebook", value: socialData.facebook.pageFollowers, color: "#3b82f6" })
    }
    if (data.length === 0) {
      return [
        { name: "Instagram", value: 2500, color: "#ec4899" },
        { name: "Facebook", value: 1800, color: "#3b82f6" },
      ]
    }
    return data
  }

  const weeklyData = getWeeklyData()
  const chartData = getChartData()
  const platformData = getPlatformData()

  const CustomTooltip: React.FC<TooltipProps<ValueType, NameType>> = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border bg-background p-2 shadow-md">
          <p className="text-sm font-medium">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-xs" style={{ color: entry.color }}>
              {entry.name}: {String(entry.value).toLocaleString()}
            </p>
          ))}
        </div>
      )
    }
    return null
  }

  return (
    <AuthGuard>
      <AppLayout>
        <div className="space-y-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-balance">Reportes</h1>
              <p className="text-muted-foreground">
                {hasConnectedAccounts 
                  ? "Datos en tiempo real de tus redes sociales" 
                  : "Resumen semanal de tu desempeño"}
              </p>
            </div>
            {hasConnectedAccounts && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => refetch()}
                disabled={isLoading}
              >
                <RefreshCw className={cn("h-4 w-4 mr-2", isLoading && "animate-spin")} />
                Actualizar
              </Button>
            )}
          </div>

          {!hasConnectedAccounts && !isLoading && (
            <Card className="border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950">
              <CardContent className="flex items-center gap-4 py-4">
                <AlertCircle className="h-5 w-5 text-amber-600" />
                <div className="flex-1">
                  <p className="font-medium text-amber-800 dark:text-amber-200">
                    Conecta tus redes sociales para ver datos reales
                  </p>
                  <p className="text-sm text-amber-700 dark:text-amber-300">
                    Los datos mostrados son de ejemplo.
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
              <span className="ml-2 text-muted-foreground">Cargando datos...</span>
            </div>
          )}

          {!isLoading && (
            <>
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

              {/* Charts Section */}
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Engagement Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Engagement por publicación</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[250px]">
                      {chartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                            <XAxis 
                              dataKey="day" 
                              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} 
                              axisLine={{ stroke: 'hsl(var(--border))' }}
                            />
                            <YAxis 
                              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} 
                              axisLine={{ stroke: 'hsl(var(--border))' }}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <Area 
                              type="monotone" 
                              dataKey="engagement" 
                              stroke="#ec4899" 
                              fill="#ec4899" 
                              fillOpacity={0.2} 
                              name="Engagement"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-muted-foreground">
                          No hay datos disponibles
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Reach Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Alcance estimado</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[250px]">
                      {chartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                            <XAxis 
                              dataKey="day" 
                              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} 
                              axisLine={{ stroke: 'hsl(var(--border))' }}
                            />
                            <YAxis 
                              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} 
                              axisLine={{ stroke: 'hsl(var(--border))' }}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <Bar dataKey="reach" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Alcance" />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-muted-foreground">
                          No hay datos disponibles
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Platform Distribution */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Distribución por plataforma</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[250px] flex items-center justify-center">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={platformData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={90}
                            paddingAngle={5}
                            dataKey="value"
                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          >
                            {platformData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip content={<CustomTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Post Performance */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Resumen de publicaciones</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Total de posts</span>
                        <span className="text-2xl font-bold">{posts.length}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Publicados</span>
                        <span className="text-2xl font-bold text-green-600">{publishedPosts.length}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Seguidores totales</span>
                        <span className="text-2xl font-bold">{totalFollowers.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Engagement total</span>
                        <span className="text-2xl font-bold">{totalEngagement.toLocaleString()}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Weekly Metrics */}
              <Card>
                <CardHeader>
                  <CardTitle>Métricas {hasConnectedAccounts ? "en tiempo real" : "semanales"}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-3 md:grid-cols-2">
                    {weeklyData.map((item, index) => (
                      <div key={index} className="flex items-center justify-between rounded-lg border p-4">
                        <div className="flex-1">
                          <p className="font-medium">{item.metric}</p>
                          <p className="text-2xl font-bold">
                            {typeof item.current === 'number' ? item.current.toLocaleString() : item.current}
                            {item.unit}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="flex items-center gap-1">
                            {item.change > 0 ? (
                              <TrendingUp className="h-4 w-4 text-green-600" />
                            ) : item.change < 0 ? (
                              <TrendingDown className="h-4 w-4 text-red-600" />
                            ) : null}
                            <span className={cn("font-semibold", 
                              item.change > 0 ? "text-green-600" : 
                              item.change < 0 ? "text-red-600" : "text-muted-foreground")}>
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
              <Card className="border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-green-600" />
                    Qué funcionó
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm leading-relaxed">
                    {hasConnectedAccounts && socialData?.instagram ? (
                      <>
                        <li className="flex gap-2">
                          <span className="text-green-600">•</span>
                          <span>
                            Tu cuenta tiene <strong>{socialData.instagram.followers.toLocaleString()} seguidores</strong> con {socialData.instagram.mediaCount} publicaciones
                          </span>
                        </li>
                        <li className="flex gap-2">
                          <span className="text-green-600">•</span>
                          <span>
                            Tasa de engagement: <strong>{socialData.instagram.engagementRate}%</strong> 
                            {socialData.instagram.engagementRate > 3 ? " (Excelente)" : socialData.instagram.engagementRate > 1 ? " (Bueno)" : " (Puede mejorar)"}
                          </span>
                        </li>
                      </>
                    ) : (
                      <>
                        <li className="flex gap-2">
                          <span className="text-green-600">•</span>
                          <span>
                            Posts promocionales generaron <strong>65% más mensajes</strong> que el contenido informativo
                          </span>
                        </li>
                        <li className="flex gap-2">
                          <span className="text-green-600">•</span>
                          <span>
                            Publicar entre <strong>7-9 PM</strong> aumentó el engagement en 40%
                          </span>
                        </li>
                      </>
                    )}
                  </ul>
                </CardContent>
              </Card>

              {/* What Can Improve */}
              <Card className="border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lightbulb className="h-5 w-5 text-amber-600" />
                    Qué puede mejorar
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm leading-relaxed">
                    <li className="flex gap-2">
                      <span className="text-amber-600">•</span>
                      <span>Aumentar frecuencia de publicación para mantener el engagement</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="text-amber-600">•</span>
                      <span>Probar contenido en video para aumentar el alcance</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>

              {/* Goals */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Próximos objetivos
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm leading-relaxed">
                    <li className="flex gap-2">
                      <span>•</span>
                      <span>Mantener consistencia publicando <strong>3-4 veces por semana</strong></span>
                    </li>
                    <li className="flex gap-2">
                      <span>•</span>
                      <span>Aumentar engagement rate al <strong>5%</strong></span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </AppLayout>
    </AuthGuard>
  )
}
