"use client"

import { cn } from "@/lib/utils"
import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, TrendingDown, Minus, MessageCircle, Phone, FileText, Eye, ShoppingCart, Users, Heart, RefreshCw, AlertCircle, Instagram, Facebook, Loader2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useOnboarding } from "@/lib/onboarding-context"
import { useSocialInsights } from "@/hooks/use-social-insights"
import Link from "next/link"

export default function DashboardPage() {
  const { data } = useOnboarding()
  const { 
    data: socialData, 
    isLoading, 
    error, 
    refetch, 
    totalFollowers, 
    totalEngagement,
    hasConnectedAccounts 
  } = useSocialInsights()

  const getKPIs = () => {
    if (hasConnectedAccounts && socialData) {
      return [
        {
          title: "Seguidores totales",
          value: totalFollowers.toLocaleString(),
          change: "+0%",
          trend: "stable" as const,
          icon: Users,
          source: socialData.instagram ? "Instagram + Facebook" : "Facebook",
        },
        {
          title: "Engagement total",
          value: totalEngagement.toLocaleString(),
          change: "+0%",
          trend: "stable" as const,
          icon: Heart,
          source: "Últimas publicaciones",
        },
        {
          title: "Tasa de engagement",
          value: `${socialData.instagram?.engagementRate || 0}%`,
          change: "+0%",
          trend: "stable" as const,
          icon: TrendingUp,
          source: "Instagram",
        },
      ]
    }

    const baseKPIs = [
      {
        title: data.businessProfile.objective === "mensajes" ? "Mensajes recibidos" : "Clics totales",
        value: data.businessProfile.objective === "mensajes" ? "127" : "89",
        change: data.businessProfile.objective === "mensajes" ? "+18%" : "+24%",
        trend: "up" as const,
        icon: data.businessProfile.objective === "mensajes" ? MessageCircle : Eye,
      },
      {
        title: data.businessProfile.whatsappActive ? "Clics a WhatsApp" : "Mensajes directos",
        value: "89",
        change: "+24%",
        trend: "up" as const,
        icon: data.businessProfile.whatsappActive ? Phone : MessageCircle,
      },
      {
        title: "Publicaciones activas",
        value: "12",
        change: "0%",
        trend: "stable" as const,
        icon: FileText,
      },
    ]

    if (data.businessProfile.objective === "ventas") {
      baseKPIs[0] = {
        title: "Conversiones",
        value: "34",
        change: "+15%",
        trend: "up" as const,
        icon: ShoppingCart,
      }
    } else if (data.businessProfile.objective === "visitas") {
      baseKPIs[0] = {
        title: "Visitas al perfil",
        value: "456",
        change: "+22%",
        trend: "up" as const,
        icon: Eye,
      }
    }

    return baseKPIs
  }

  const kpis = getKPIs()

  return (
    <AuthGuard>
      <AppLayout>
        <div className="space-y-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-balance">Resumen general</h1>
              <p className="text-muted-foreground">
                {hasConnectedAccounts 
                  ? "Datos en tiempo real de tus redes sociales" 
                  : "Últimos 7 días de tu presencia en redes sociales"}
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
                    Los datos mostrados son de ejemplo. Conecta Instagram o Facebook para ver tus métricas reales.
                  </p>
                </div>
                <Button asChild size="sm">
                  <Link href="/conectar-redes">Conectar redes</Link>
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

              {/* Connected Accounts Summary */}
              {hasConnectedAccounts && socialData && (
                <div className="grid gap-4 md:grid-cols-2">
                  {socialData.instagram && (
                    <Card>
                      <CardHeader className="flex flex-row items-center gap-2 pb-2">
                        <Instagram className="h-5 w-5 text-pink-500" />
                        <CardTitle className="text-base">Instagram</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-muted-foreground">Seguidores</p>
                            <p className="text-xl font-bold">{socialData.instagram.followers.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Publicaciones</p>
                            <p className="text-xl font-bold">{socialData.instagram.mediaCount}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Alcance</p>
                            <p className="text-xl font-bold">{socialData.instagram.reach.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Engagement</p>
                            <p className="text-xl font-bold">{socialData.instagram.engagementRate}%</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {socialData.facebook && (
                    <Card>
                      <CardHeader className="flex flex-row items-center gap-2 pb-2">
                        <Facebook className="h-5 w-5 text-blue-500" />
                        <CardTitle className="text-base">Facebook</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-muted-foreground">Seguidores</p>
                            <p className="text-xl font-bold">{socialData.facebook.pageFollowers.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Me gusta</p>
                            <p className="text-xl font-bold">{socialData.facebook.pageLikes.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Impresiones</p>
                            <p className="text-xl font-bold">{socialData.facebook.pageImpressions.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Interacciones</p>
                            <p className="text-xl font-bold">{socialData.facebook.postEngagements.toLocaleString()}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* Recent Posts */}
              {hasConnectedAccounts && socialData && (socialData.instagram?.recentPosts?.length || socialData.facebook?.recentPosts?.length) && (
                <Card>
                  <CardHeader>
                    <CardTitle>Publicaciones recientes</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {socialData.instagram?.recentPosts?.slice(0, 5).map((post) => (
                        <div key={post.id} className="flex items-start gap-4 border-b pb-4 last:border-0">
                          <Instagram className="h-5 w-5 text-pink-500 mt-1" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm line-clamp-2">{post.caption || "(Sin texto)"}</p>
                            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                              <span>{post.likeCount} likes</span>
                              <span>{post.commentsCount} comentarios</span>
                              <span>{new Date(post.timestamp).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                      {socialData.facebook?.recentPosts?.slice(0, 5).map((post) => (
                        <div key={post.id} className="flex items-start gap-4 border-b pb-4 last:border-0">
                          <Facebook className="h-5 w-5 text-blue-500 mt-1" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm line-clamp-2">{post.message || "(Sin texto)"}</p>
                            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                              <span>{post.likes} likes</span>
                              <span>{post.comments} comentarios</span>
                              <span>{post.shares} compartidos</span>
                              <span>{new Date(post.createdTime).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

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
                        {hasConnectedAccounts && socialData?.instagram
                          ? `Tu cuenta de Instagram tiene ${socialData.instagram.followers.toLocaleString()} seguidores con una tasa de engagement del ${socialData.instagram.engagementRate}%. ${socialData.instagram.engagementRate > 3 ? "¡Excelente engagement!" : "Considera publicar contenido más interactivo para mejorar."}`
                          : data.businessProfile.objective === "mensajes"
                            ? "Los posts promocionales están generando más mensajes. Recomendamos aumentar este tipo de contenido esta semana para maximizar el engagement."
                            : data.businessProfile.objective === "visitas"
                              ? "Los posts con fotos del negocio están aumentando las visitas al perfil. Considera compartir más contenido visual de tu ubicación."
                              : "Las promociones con descuentos limitados están convirtiendo mejor. Recomendamos agregar urgencia en los próximos posts."}
                      </p>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </>
          )}
        </div>
      </AppLayout>
    </AuthGuard>
  )
}
