"use client"

import { cn } from "@/lib/utils"
import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TrendingUp, TrendingDown, Lightbulb, Target, RefreshCw, AlertCircle, Instagram, Facebook, Loader2 } from "lucide-react"
import { useSocialInsights } from "@/hooks/use-social-insights"
import Link from "next/link"

const demoWeeklyData = [
  { metric: "Mensajes recibidos", current: 127, previous: 108, change: 18 },
  { metric: "Clics a WhatsApp", current: 89, previous: 72, change: 24 },
  { metric: "Alcance total", current: 3420, previous: 2890, change: 18 },
  { metric: "Engagement rate", current: 4.2, previous: 3.6, change: 17, unit: "%" },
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

  const weeklyData = getWeeklyData()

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

              {/* Weekly Metrics */}
              <Card>
                <CardHeader>
                  <CardTitle>Métricas {hasConnectedAccounts ? "en tiempo real" : "semanales"}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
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
                              <TrendingUp className="h-4 w-4 text-success" />
                            ) : item.change < 0 ? (
                              <TrendingDown className="h-4 w-4 text-destructive" />
                            ) : null}
                            <span className={cn("font-semibold", 
                              item.change > 0 ? "text-success" : 
                              item.change < 0 ? "text-destructive" : "text-muted-foreground")}>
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

              {/* Recent Posts from real data */}
              {hasConnectedAccounts && socialData && (
                <Card>
                  <CardHeader>
                    <CardTitle>Publicaciones más recientes</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {socialData.instagram?.recentPosts?.slice(0, 3).map((post) => (
                        <div key={post.id} className="flex items-start gap-4 border-b pb-4 last:border-0">
                          <Instagram className="h-5 w-5 text-pink-500 mt-1" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm line-clamp-2">{post.caption || "(Sin texto)"}</p>
                            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                              <span>{post.likeCount} likes</span>
                              <span>{post.commentsCount} comentarios</span>
                            </div>
                          </div>
                        </div>
                      ))}
                      {socialData.facebook?.recentPosts?.slice(0, 3).map((post) => (
                        <div key={post.id} className="flex items-start gap-4 border-b pb-4 last:border-0">
                          <Facebook className="h-5 w-5 text-blue-500 mt-1" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm line-clamp-2">{post.message || "(Sin texto)"}</p>
                            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                              <span>{post.likes} likes</span>
                              <span>{post.comments} comentarios</span>
                              <span>{post.shares} compartidos</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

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
                    {hasConnectedAccounts && socialData?.instagram ? (
                      <>
                        <li className="flex gap-2">
                          <span className="text-success">•</span>
                          <span>
                            Tu cuenta tiene <strong>{socialData.instagram.followers.toLocaleString()} seguidores</strong> con {socialData.instagram.mediaCount} publicaciones
                          </span>
                        </li>
                        <li className="flex gap-2">
                          <span className="text-success">•</span>
                          <span>
                            Tasa de engagement: <strong>{socialData.instagram.engagementRate}%</strong> 
                            {socialData.instagram.engagementRate > 3 ? " (Excelente)" : socialData.instagram.engagementRate > 1 ? " (Bueno)" : " (Puede mejorar)"}
                          </span>
                        </li>
                      </>
                    ) : (
                      <>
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
                      </>
                    )}
                  </ul>
                </CardContent>
              </Card>

              {/* What Can Improve */}
              <Card className="border-warning/20 bg-warning/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lightbulb className="h-5 w-5 text-warning" />
                    Qué puede mejorar
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm leading-relaxed">
                    <li className="flex gap-2">
                      <span className="text-warning">•</span>
                      <span>
                        Aumentar frecuencia de publicación para mantener el engagement
                      </span>
                    </li>
                    <li className="flex gap-2">
                      <span className="text-warning">•</span>
                      <span>
                        Probar contenido en video para aumentar el alcance
                      </span>
                    </li>
                    <li className="flex gap-2">
                      <span className="text-warning">•</span>
                      <span>
                        Usar más llamadas a la acción en los captions
                      </span>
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
                      <span>
                        Mantener consistencia publicando <strong>3-4 veces por semana</strong>
                      </span>
                    </li>
                    <li className="flex gap-2">
                      <span>•</span>
                      <span>
                        Aumentar engagement rate al <strong>5%</strong>
                      </span>
                    </li>
                    <li className="flex gap-2">
                      <span>•</span>
                      <span>
                        Responder a todos los comentarios en <strong>menos de 24 horas</strong>
                      </span>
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
