"use client"


import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { TrendingUp, TrendingDown, MessageCircle, Phone, Eye, Users, Heart, RefreshCw, AlertCircle, Instagram, Facebook, Loader2, Globe, MapPin, BarChart3, Clock, Calendar, Target, Zap, ThumbsUp, Share2, Bookmark, Play, MousePointer, Mail, Navigation, Image as ImageIcon, Video, Layers, Sparkles } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useSocialInsights } from "@/hooks/use-social-insights"
import { useAIAnalysis } from "@/hooks/use-ai-analysis"
import { useMetricsHistory } from "@/hooks/use-metrics-history"
import { useStrategy } from "@/hooks/use-strategy"
import { useOnboarding } from "@/lib/onboarding-context"
import { StrategyWidget, NoStrategyWidget, NextActionWidget } from "@/components/strategy-widgets"
import { PerformanceInsights } from "@/components/performance-insights"
import { PlanWidgets } from "@/components/plan-specific-widgets"
import { AgentCommandCenter } from "@/components/agent-command-center"
import Link from "next/link"
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts"
import { toast } from "sonner"
import { csrfFetch } from "@/hooks/use-csrf"

// Force dynamic rendering (requires providers)
export const dynamic = 'force-dynamic';


const CHART_COLORS = ["#8b5cf6", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#ec4899"]

interface AutomationStatusData {
  plan: string
  usage: {
    postsThisMonth: number
    remainingPosts: number | null
  }
  defaults: {
    postsPerRun: number
    maxScheduleDays: number
    mode: string
  }
  readiness: {
    hasActiveStrategy: boolean
    hasConnectedAccounts: boolean
    activeProfile: { pageName: string } | null
  }
}

interface AutomationRunResult {
  generatedIdeas: number
  createdPosts: number
  skipped: number
}

interface ActiveProfileContextResponse {
  activeProfile?: {
    platform: "facebook" | "instagram"
    pageId: string
    pageName: string
  }
  context?: {
    businessType?: string
    businessDescription?: string
    goals?: string[]
    brandTone?: string
  }
}

export default function DashboardPage() {
  const {
    data: socialData,
    isLoading,
    error: _error,
    refetch,
    totalFollowers,
    totalEngagement,
    totalProfileViews,
    totalWebsiteClicks,
    totalReach,
    totalImpressions,
    hasConnectedAccounts
  } = useSocialInsights()

  const { analysis: aiAnalysis, isAnalyzing, analyzeInsights, error: aiError } = useAIAnalysis()
  const { history, isLoading: historyLoading, saveSnapshot, isSaving } = useMetricsHistory(30)
  const { data: onboardingData } = useOnboarding()
  const { strategy, profile, isLoading: strategyLoading, generateStrategy, hasActiveStrategy } = useStrategy()
  const [automationStatus, setAutomationStatus] = useState<AutomationStatusData | null>(null)
  const [automationLoading, setAutomationLoading] = useState(false)
  const [automationRunning, setAutomationRunning] = useState(false)
  const [automationResult, setAutomationResult] = useState<AutomationRunResult | null>(null)
  const canRunAutopilot = !!automationStatus?.readiness?.hasActiveStrategy && !!automationStatus?.readiness?.hasConnectedAccounts

  const getActiveProfileContext = async (): Promise<ActiveProfileContextResponse | null> => {
    try {
      const response = await fetch(`/api/profile-context/active?_ts=${Date.now()}`, {
        credentials: "include",
        cache: "no-store",
      })
      if (!response.ok) return null
      return (await response.json()) as ActiveProfileContextResponse
    } catch {
      return null
    }
  }

  const fetchAutomationStatus = async () => {
    try {
      setAutomationLoading(true)
      const res = await fetch(`/api/agents/automation/status?_ts=${Date.now()}`, {
        credentials: "include",
        cache: "no-store",
      })
      if (!res.ok) {
        const payload = await res.json().catch(() => null)
        const backendMessage = payload?.message || payload?.error

        if (res.status === 404) {
          setAutomationStatus(null)
          console.warn("[Autopiloto] Ruta no encontrada. Reinicia el servidor para cargar /api/agents/automation/status")
          toast.error("Autopiloto no disponible (ruta no cargada). Reinicia el servidor.")
          return
        }

        if (res.status === 401) {
          setAutomationStatus(null)
          return
        }

        throw new Error(backendMessage || `No se pudo obtener estado del autopiloto (HTTP ${res.status})`)
      }
      const data = await res.json()
      setAutomationStatus(data)
    } catch (error) {
      const message = error instanceof Error ? error.message : "Error cargando estado del autopiloto"
      console.error("Automation status error:", error)
      toast.error(message)
      setAutomationStatus(null)
    } finally {
      setAutomationLoading(false)
    }
  }

  const handleRunViralAutopilot = async () => {
    try {
      setAutomationRunning(true)
      const requestedCount = automationStatus?.defaults?.postsPerRun || 3
      const res = await csrfFetch("/api/agents/automation/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          requestedCount,
          platform: "both",
          autoSchedule: true,
        }),
      })

      const data = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(data?.message || data?.error || "No se pudo ejecutar el autopiloto")
      }

      setAutomationResult({
        generatedIdeas: data.generatedIdeas || 0,
        createdPosts: data.createdPosts || 0,
        skipped: data.skipped || 0,
      })

      toast.success(`Autopiloto ejecutado: ${data.createdPosts || 0} posts creados`)
      await fetchAutomationStatus()
    } catch (error) {
      const message = error instanceof Error ? error.message : "Error ejecutando autopiloto"
      toast.error(message)
    } finally {
      setAutomationRunning(false)
    }
  }

  useEffect(() => {
    if (!isLoading) {
      void fetchAutomationStatus()
    }
  }, [isLoading])

  const handleGenerateStrategy = async () => {
    try {
      const activeContext = await getActiveProfileContext()
      const ctx = activeContext?.context
      const activePageName = activeContext?.activeProfile?.pageName
      const onboardingProfile = onboardingData?.businessProfile

      await generateStrategy({
        businessName: activePageName || profile?.businessName || onboardingData?.businessName || "Mi Negocio",
        businessType: ctx?.businessType?.trim() || profile?.businessType || onboardingProfile?.businessType || "general",
        businessDescription:
          ctx?.businessDescription?.trim() ||
          profile?.businessDescription ||
          onboardingProfile?.businessDescription ||
          (activePageName ? `Negocio asociado a la página ${activePageName}.` : ""),
        city: profile?.city || onboardingProfile?.city || "",
        brandTone: ctx?.brandTone?.trim() || profile?.brandTone || onboardingData?.brandRules?.tone,
      })
      toast.success("Estrategia generada exitosamente")
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error al generar estrategia"
      toast.error(message)
      console.error("Error generating strategy:", err)
    }
  }

  const handleAIAnalysis = async () => {
    if (!socialData) return
    try {
      const activeContext = await getActiveProfileContext()
      const ctx = activeContext?.context
      const activePageName = activeContext?.activeProfile?.pageName
      const onboardingProfile = onboardingData?.businessProfile

      const instagram = socialData.instagram
        ? {
            engagement: socialData.instagram.engagementRate || 0,
            reach: socialData.instagram.reach || 0,
            impressions: socialData.instagram.impressions || 0,
            followers: socialData.instagram.followers || 0,
          }
        : null

      const facebook = socialData.facebook
        ? {
            engagement: socialData.facebook.postEngagements || 0,
            reach: socialData.facebook.pageReach || 0,
            impressions: socialData.facebook.pageImpressions || 0,
            followers: socialData.facebook.pageFollowers || 0,
          }
        : null

      await analyzeInsights({
        instagram,
        facebook,
        businessType: ctx?.businessType?.trim() || profile?.businessType || onboardingProfile?.businessType || "general",
        businessDescription:
          ctx?.businessDescription?.trim() ||
          profile?.businessDescription ||
          onboardingProfile?.businessDescription ||
          (activePageName ? `Negocio asociado a la página ${activePageName}.` : "Negocio local enfocado en crecimiento en redes sociales."),
        city: profile?.city || onboardingProfile?.city,
      })
      toast.success("Análisis IA generado")
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error al analizar métricas"
      toast.error(message)
      console.error("AI analysis error:", err)
    }
  }

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + "M"
    if (num >= 1000) return (num / 1000).toFixed(1) + "K"
    return num.toLocaleString()
  }

  const getEngagementRating = (rate: number) => {
    if (rate >= 6) return { label: "Excelente", color: "text-green-500", bg: "bg-green-100" }
    if (rate >= 3) return { label: "Bueno", color: "text-blue-500", bg: "bg-blue-100" }
    if (rate >= 1) return { label: "Promedio", color: "text-yellow-500", bg: "bg-yellow-100" }
    return { label: "Bajo", color: "text-red-500", bg: "bg-red-100" }
  }

  const generateRecommendations = () => {
    const recommendations: Array<{ title: string; description: string; priority: "alta" | "media" | "baja"; icon: any }> = []
    
    if (socialData?.instagram) {
      const ig = socialData.instagram
      
      if (ig.engagementRate < 1) {
        recommendations.push({
          title: "Mejorar engagement en Instagram",
          description: "Tu tasa está por debajo del 1%. Usa más llamados a la acción, responde comentarios rápidamente y publica contenido interactivo como encuestas.",
          priority: "alta",
          icon: Heart
        })
      }
      
      if (ig.websiteClicks < 10) {
        recommendations.push({
          title: "Aumentar clics al sitio web",
          description: "Usa el sticker de enlace en Stories, menciona tu link en bio frecuentemente y crea contenido que dirija al sitio.",
          priority: "alta",
          icon: Globe
        })
      }
      
      if (ig.profileViews > 0 && ig.websiteClicks / ig.profileViews < 0.05) {
        recommendations.push({
          title: "Optimizar conversión de perfil",
          description: `Solo ${Math.round((ig.websiteClicks / ig.profileViews) * 100)}% de visitas hace clic en tu web. Mejora tu bio con propuesta de valor clara.`,
          priority: "media",
          icon: Target
        })
      }
      
      const bestType = Object.entries(ig.contentTypeBreakdown)
        .filter(([_, data]) => data.count > 0)
        .sort((a, b) => b[1].avgEngagement - a[1].avgEngagement)[0]
      
      if (bestType) {
        const typeNames: Record<string, string> = { images: "imágenes", videos: "videos", carousels: "carruseles", reels: "reels" }
        recommendations.push({
          title: `Potenciar ${typeNames[bestType[0]]}`,
          description: `Este formato tiene ${bestType[1].avgEngagement} interacciones promedio. Aumenta su frecuencia para maximizar resultados.`,
          priority: "media",
          icon: Zap
        })
      }
      
      if (ig.totalSaved > ig.totalLikes * 0.1) {
        recommendations.push({
          title: "Capitalizar contenido guardado",
          description: "Tu contenido tiene alta tasa de guardados. Crea más contenido educativo o de referencia.",
          priority: "baja",
          icon: Bookmark
        })
      }
      
      if (ig.storyMetrics && ig.storyMetrics.avgExitRate > 50) {
        recommendations.push({
          title: "Mejorar retención en Stories",
          description: `Tu tasa de salida es del ${ig.storyMetrics.avgExitRate}%. Crea contenido más cautivador en los primeros segundos y usa encuestas o preguntas interactivas.`,
          priority: "media",
          icon: Eye
        })
      }
      
      if (ig.storyMetrics && ig.storyMetrics.totalReplies < 5 && ig.storyMetrics.totalImpressions > 100) {
        recommendations.push({
          title: "Aumentar interacción en Stories",
          description: "Pocas respuestas en Stories. Usa stickers de preguntas, encuestas y sliders de emoji para fomentar participación.",
          priority: "media",
          icon: MessageCircle
        })
      }
    }
    
    if (socialData?.facebook) {
      const fb = socialData.facebook
      
      if (fb.websiteClicks < 10) {
        recommendations.push({
          title: "Aumentar tráfico web desde Facebook",
          description: "Añade botones de CTA claros en publicaciones y actualiza el botón de acción de tu página.",
          priority: "alta",
          icon: MousePointer
        })
      }
      
      if (fb.netFansGrowth < 0) {
        recommendations.push({
          title: "Retener seguidores de Facebook",
          description: "Estás perdiendo más fans de los que ganas. Revisa frecuencia y calidad de contenido.",
          priority: "alta",
          icon: Users
        })
      }
      
      if (fb.videoViews > 0 && fb.videoViewTime / fb.videoViews < 10000) {
        recommendations.push({
          title: "Mejorar retención de videos",
          description: "El tiempo promedio de visualización es bajo. Captura atención en los primeros 3 segundos.",
          priority: "media",
          icon: Play
        })
      }
    }
    
    if (!hasConnectedAccounts) {
      recommendations.push({
        title: "Conectar redes sociales",
        description: "Conecta Instagram y Facebook para obtener análisis detallados y recomendaciones personalizadas.",
        priority: "alta",
        icon: AlertCircle
      })
    }
    
    return recommendations.slice(0, 6)
  }

  const recommendations = generateRecommendations()

  const getHourlyChartData = () => {
    const hours = Array.from({ length: 24 }, (_, i) => i)
    return hours.map(hour => ({
      hour: `${hour}:00`,
      instagram: socialData?.instagram?.hourlyEngagement?.[hour] || 0,
      facebook: socialData?.facebook?.hourlyEngagement?.[hour] || 0,
    }))
  }

  const getDayOfWeekChartData = () => {
    const days = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"]
    const dayLabels = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"]
    return days.map((day, i) => ({
      day: dayLabels[i],
      instagram: socialData?.instagram?.dayOfWeekEngagement?.[day] || 0,
      facebook: socialData?.facebook?.dayOfWeekEngagement?.[day] || 0,
    }))
  }

  const getContentTypeData = () => {
    if (!socialData?.instagram?.contentTypeBreakdown) return []
    const breakdown = socialData.instagram.contentTypeBreakdown
    return [
      { name: "Imágenes", value: breakdown.images.count, engagement: breakdown.images.avgEngagement },
      { name: "Videos", value: breakdown.videos.count, engagement: breakdown.videos.avgEngagement },
      { name: "Carruseles", value: breakdown.carousels.count, engagement: breakdown.carousels.avgEngagement },
      { name: "Reels", value: breakdown.reels.count, engagement: breakdown.reels.avgEngagement },
    ].filter(item => item.value > 0)
  }

  const getDailyTrendData = () => {
    const igData = socialData?.instagram?.dailyMetrics || []
    const fbData = socialData?.facebook?.dailyMetrics || []
    
    const allDates = new Set([...igData.map(d => d.date), ...fbData.map(d => d.date)])
    const sortedDates = Array.from(allDates).sort()
    
    return sortedDates.map(date => {
      const ig = igData.find(d => d.date === date)
      const fb = fbData.find(d => d.date === date)
      return {
        date: new Date(date).toLocaleDateString("es", { day: "numeric", month: "short" }),
        reach: (ig?.reach || 0) + (fb?.reach || 0),
        impressions: (ig?.impressions || 0) + (fb?.impressions || 0),
        profileViews: (ig?.profileViews || 0) + (fb?.pageViews || 0),
        websiteClicks: (ig?.websiteClicks || 0),
      }
    })
  }

  return (
    <AuthGuard>
      <AppLayout>
        <div className="space-y-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold">Dashboard Analítico</h1>
              <p className="text-muted-foreground">
                {hasConnectedAccounts 
                  ? "Análisis completo de tus redes sociales en tiempo real" 
                  : "Conecta tus redes para ver datos reales"}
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
            <div className="space-y-4">
              <Card className="border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950">
                <CardContent className="flex items-center gap-4 py-4">
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                  <div className="flex-1">
                    <p className="font-medium text-amber-800 dark:text-amber-200">
                      Conecta tus redes sociales para análisis completo
                    </p>
                    <p className="text-sm text-amber-700 dark:text-amber-300">
                      Obtén métricas detalladas, análisis de audiencia y recomendaciones personalizadas.
                    </p>
                  </div>
                  <Button asChild size="sm">
                    <Link href="/conectar-redes">Conectar redes</Link>
                  </Button>
                </CardContent>
              </Card>

              {/* Widget de estrategia para usuarios nuevos */}
              <NoStrategyWidget
                onGenerate={handleGenerateStrategy}
                isLoading={strategyLoading}
              />
            </div>
          )}

          {isLoading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">Cargando datos...</span>
            </div>
          )}

          {!isLoading && hasConnectedAccounts && (
            <>
              {(socialData?.instagramError || socialData?.facebookError) && (
                <Card className="border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40">
                  <CardContent className="pt-6">
                    <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                      Hay perfiles desalineados entre redes
                    </p>
                    {socialData?.instagramError && (
                      <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                        Instagram: {socialData.instagramError}
                      </p>
                    )}
                    {socialData?.facebookError && (
                      <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                        Facebook: {socialData.facebookError}
                      </p>
                    )}
                    <p className="text-xs text-amber-700 dark:text-amber-300 mt-2">
                      Ve a <Link href="/conectar-redes" className="underline">Conectar Redes</Link> y selecciona la misma página en Facebook e Instagram.
                    </p>
                  </CardContent>
                </Card>
              )}

              <AgentCommandCenter
                hasActiveStrategy={hasActiveStrategy}
                strategyLoading={strategyLoading}
                onGenerateStrategy={handleGenerateStrategy}
                hasConnectedAccounts={hasConnectedAccounts}
                automationLoading={automationLoading}
                automationRunning={automationRunning}
                canRunAutopilot={canRunAutopilot}
                onRunAutopilot={handleRunViralAutopilot}
                automationPlan={automationStatus?.plan}
                activeProfileName={automationStatus?.readiness?.activeProfile?.pageName || socialData?.activeProfile?.pageName || null}
              />

              {automationResult && (
                <Card className="border-primary/20">
                  <CardContent className="pt-6 text-sm">
                    <p className="font-medium mb-1">Última ejecución de Autopiloto</p>
                    <div className="grid gap-1 sm:grid-cols-3">
                      <p>Ideas generadas: <span className="font-semibold">{automationResult.generatedIdeas}</span></p>
                      <p>Posts creados: <span className="font-semibold">{automationResult.createdPosts}</span></p>
                      <p>Omitidos: <span className="font-semibold">{automationResult.skipped}</span></p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Widgets de Estrategia AaaS */}
              <div className="grid gap-4 md:grid-cols-2">
                {!hasActiveStrategy ? (
                  <NoStrategyWidget
                    onGenerate={handleGenerateStrategy}
                    isLoading={strategyLoading}
                  />
                ) : strategy ? (
                  <>
                    <StrategyWidget strategy={strategy} />
                    <NextActionWidget strategy={strategy} />
                  </>
                ) : null}
              </div>

              {/* Widgets específicos por plan */}
              <PlanWidgets />

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Seguidores totales</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold">{formatNumber(totalFollowers)}</div>
                    <div className="flex items-center gap-2 mt-1">
                      {socialData?.instagram && <Badge variant="outline" className="text-xs"><Instagram className="h-3 w-3 mr-1" />{formatNumber(socialData.instagram.followers)}</Badge>}
                      {socialData?.facebook && <Badge variant="outline" className="text-xs"><Facebook className="h-3 w-3 mr-1" />{formatNumber(socialData.facebook.pageFollowers)}</Badge>}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Visitas al perfil</CardTitle>
                    <Eye className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold">{formatNumber(totalProfileViews)}</div>
                    <p className="text-xs text-muted-foreground mt-1">Últimas 24 horas</p>
                  </CardContent>
                </Card>

                <Card className="border-primary/30 bg-primary/5">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium">Clics al sitio web</CardTitle>
                    <Globe className="h-4 w-4 text-primary" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-primary">{formatNumber(totalWebsiteClicks)}</div>
                    <p className="text-xs text-muted-foreground mt-1">Tráfico desde redes</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Alcance total</CardTitle>
                    <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold">{formatNumber(totalReach)}</div>
                    <p className="text-xs text-muted-foreground mt-1">Cuentas únicas alcanzadas</p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Impresiones</CardTitle>
                    <Eye className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatNumber(totalImpressions)}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Interacciones</CardTitle>
                    <Heart className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatNumber(totalEngagement)}</div>
                  </CardContent>
                </Card>

                {socialData?.instagram && (
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">Tasa de engagement</CardTitle>
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-2">
                        <span className="text-2xl font-bold">{socialData.instagram.engagementRate}%</span>
                        <Badge className={cn("text-xs", getEngagementRating(socialData.instagram.engagementRate).bg, getEngagementRating(socialData.instagram.engagementRate).color)}>
                          {getEngagementRating(socialData.instagram.engagementRate).label}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {socialData?.instagram && (
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">Guardados</CardTitle>
                      <Bookmark className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{formatNumber(socialData.instagram.totalSaved)}</div>
                    </CardContent>
                  </Card>
                )}
              </div>

              <Tabs defaultValue="overview" className="space-y-4">
                <TabsList className="grid w-full grid-cols-3 sm:grid-cols-7 lg:w-auto lg:inline-grid">
                  <TabsTrigger value="overview">Resumen</TabsTrigger>
                  <TabsTrigger value="content">Contenido</TabsTrigger>
                  <TabsTrigger value="audience">Audiencia</TabsTrigger>
                  <TabsTrigger value="timing">Horarios</TabsTrigger>
                  <TabsTrigger value="actions">Acciones</TabsTrigger>
                  <TabsTrigger value="history">Histórico</TabsTrigger>
                  <TabsTrigger value="performance">Rendimiento</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4">
                  {getDailyTrendData().length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Tendencia de métricas</CardTitle>
                        <CardDescription>Alcance e impresiones de los últimos días</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="h-[300px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={getDailyTrendData()}>
                              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                              <XAxis dataKey="date" className="text-xs" />
                              <YAxis className="text-xs" />
                              <Tooltip />
                              <Area type="monotone" dataKey="reach" name="Alcance" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.3} />
                              <Area type="monotone" dataKey="impressions" name="Impresiones" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.3} />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  <div className="grid gap-4 md:grid-cols-2">
                    {socialData?.instagram && (
                      <Card>
                        <CardHeader className="flex flex-row items-center gap-2 pb-2">
                          <Instagram className="h-5 w-5 text-pink-500" />
                          <div>
                            <CardTitle className="text-base">Instagram</CardTitle>
                            <CardDescription>Resumen de métricas</CardDescription>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div className="text-center p-3 rounded-lg bg-muted/50">
                              <p className="text-muted-foreground text-xs">Seguidores</p>
                              <p className="text-lg font-bold">{formatNumber(socialData.instagram.followers)}</p>
                            </div>
                            <div className="text-center p-3 rounded-lg bg-muted/50">
                              <p className="text-muted-foreground text-xs">Posts</p>
                              <p className="text-lg font-bold">{socialData.instagram.mediaCount}</p>
                            </div>
                            <div className="text-center p-3 rounded-lg bg-muted/50">
                              <p className="text-muted-foreground text-xs">Engagement</p>
                              <p className="text-lg font-bold">{socialData.instagram.engagementRate}%</p>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Alcance</span>
                              <span className="font-medium">{formatNumber(socialData.instagram.reach)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Impresiones</span>
                              <span className="font-medium">{formatNumber(socialData.instagram.impressions)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Visitas al perfil</span>
                              <span className="font-medium">{formatNumber(socialData.instagram.profileViews)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Clics al sitio web</span>
                              <span className="font-medium text-primary">{formatNumber(socialData.instagram.websiteClicks)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Promedio likes/post</span>
                              <span className="font-medium">{socialData.instagram.avgLikesPerPost}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Promedio comentarios/post</span>
                              <span className="font-medium">{socialData.instagram.avgCommentsPerPost}</span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {socialData?.facebook && (
                      <Card>
                        <CardHeader className="flex flex-row items-center gap-2 pb-2">
                          <Facebook className="h-5 w-5 text-blue-500" />
                          <div>
                            <CardTitle className="text-base">Facebook</CardTitle>
                            <CardDescription>Resumen de métricas</CardDescription>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div className="text-center p-3 rounded-lg bg-muted/50">
                              <p className="text-muted-foreground text-xs">Seguidores</p>
                              <p className="text-lg font-bold">{formatNumber(socialData.facebook.pageFollowers)}</p>
                            </div>
                            <div className="text-center p-3 rounded-lg bg-muted/50">
                              <p className="text-muted-foreground text-xs">Me gusta</p>
                              <p className="text-lg font-bold">{formatNumber(socialData.facebook.pageLikes)}</p>
                            </div>
                            <div className="text-center p-3 rounded-lg bg-muted/50">
                              <p className="text-muted-foreground text-xs">Nuevos fans</p>
                              <p className="text-lg font-bold text-green-500">+{socialData.facebook.newFans}</p>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Impresiones</span>
                              <span className="font-medium">{formatNumber(socialData.facebook.pageImpressions)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Vistas de página</span>
                              <span className="font-medium">{formatNumber(socialData.facebook.pageViews)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Usuarios comprometidos</span>
                              <span className="font-medium">{formatNumber(socialData.facebook.pageEngagedUsers)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Clics al sitio web</span>
                              <span className="font-medium text-primary">{formatNumber(socialData.facebook.websiteClicks)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Vistas de video</span>
                              <span className="font-medium">{formatNumber(socialData.facebook.videoViews)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Promedio alcance/post</span>
                              <span className="font-medium">{socialData.facebook.avgReachPerPost}</span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="content" className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    {getContentTypeData().length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base">Tipos de contenido</CardTitle>
                          <CardDescription>Distribución y engagement por formato</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="h-[250px]">
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={getContentTypeData()}
                                  cx="50%"
                                  cy="50%"
                                  innerRadius={60}
                                  outerRadius={80}
                                  paddingAngle={5}
                                  dataKey="value"
                                >
                                  {getContentTypeData().map((_, index) => (
                                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                                  ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                          <div className="mt-4 space-y-2">
                            {getContentTypeData().map((item, i) => (
                              <div key={item.name} className="flex items-center justify-between text-sm">
                                <div className="flex items-center gap-2">
                                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: CHART_COLORS[i] }} />
                                  <span>{item.name}</span>
                                </div>
                                <span className="font-medium">{item.engagement} eng. prom.</span>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {socialData?.instagram?.bestPerformingPost && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base flex items-center gap-2">
                            <Sparkles className="h-4 w-4 text-yellow-500" />
                            Mejor publicación
                          </CardTitle>
                          <CardDescription>Mayor engagement reciente</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            <p className="text-sm line-clamp-3">{socialData.instagram.bestPerformingPost.caption || "(Sin texto)"}</p>
                            <div className="flex flex-wrap gap-2">
                              <Badge variant="outline"><ThumbsUp className="h-3 w-3 mr-1" />{socialData.instagram.bestPerformingPost.likeCount}</Badge>
                              <Badge variant="outline"><MessageCircle className="h-3 w-3 mr-1" />{socialData.instagram.bestPerformingPost.commentsCount}</Badge>
                              {socialData.instagram.bestPerformingPost.saved && <Badge variant="outline"><Bookmark className="h-3 w-3 mr-1" />{socialData.instagram.bestPerformingPost.saved}</Badge>}
                              {socialData.instagram.bestPerformingPost.shares && <Badge variant="outline"><Share2 className="h-3 w-3 mr-1" />{socialData.instagram.bestPerformingPost.shares}</Badge>}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {new Date(socialData.instagram.bestPerformingPost.timestamp).toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" })}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </div>

                  {socialData?.instagram?.storyMetrics && (socialData.instagram.storyMetrics.totalImpressions > 0 || socialData.instagram.recentStories?.length > 0) && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base flex items-center gap-2">
                          <Instagram className="h-4 w-4 text-pink-500" />
                          Instagram Stories
                        </CardTitle>
                        <CardDescription>Métricas de tus historias activas</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid gap-4 md:grid-cols-5 mb-4">
                          <div className="text-center p-3 rounded-lg bg-muted/50">
                            <p className="text-muted-foreground text-xs">Impresiones</p>
                            <p className="text-lg font-bold">{formatNumber(socialData.instagram.storyMetrics.totalImpressions)}</p>
                          </div>
                          <div className="text-center p-3 rounded-lg bg-muted/50">
                            <p className="text-muted-foreground text-xs">Alcance</p>
                            <p className="text-lg font-bold">{formatNumber(socialData.instagram.storyMetrics.totalReach)}</p>
                          </div>
                          <div className="text-center p-3 rounded-lg bg-muted/50">
                            <p className="text-muted-foreground text-xs">Respuestas</p>
                            <p className="text-lg font-bold">{socialData.instagram.storyMetrics.totalReplies}</p>
                          </div>
                          <div className="text-center p-3 rounded-lg bg-muted/50">
                            <p className="text-muted-foreground text-xs">Tasa salida</p>
                            <p className="text-lg font-bold">{socialData.instagram.storyMetrics.avgExitRate}%</p>
                          </div>
                          <div className="text-center p-3 rounded-lg bg-green-50 dark:bg-green-950">
                            <p className="text-muted-foreground text-xs">Completadas</p>
                            <p className="text-lg font-bold text-green-600">{socialData.instagram.storyMetrics.avgCompletionRate}%</p>
                          </div>
                        </div>
                        {socialData.instagram.recentStories?.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-sm font-medium">Stories activas ({socialData.instagram.recentStories.length})</p>
                            <div className="flex gap-2 overflow-x-auto pb-2">
                              {socialData.instagram.recentStories.map((story) => (
                                <div key={story.id} className="flex-shrink-0 text-center p-2 rounded-lg border bg-card min-w-[100px]">
                                  <p className="text-xs font-medium">{formatNumber(story.impressions)}</p>
                                  <p className="text-[10px] text-muted-foreground">impresiones</p>
                                  <p className="text-xs font-medium mt-1">{story.replies}</p>
                                  <p className="text-[10px] text-muted-foreground">respuestas</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  <Card>
                    <CardHeader>
                      <CardTitle>Publicaciones recientes</CardTitle>
                      <CardDescription>Rendimiento de tus últimos posts</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-[400px]">
                        <div className="space-y-4">
                          {socialData?.instagram?.recentPosts?.map((post) => (
                            <div key={post.id} className="flex items-start gap-4 border-b pb-4 last:border-0">
                              <Instagram className="h-5 w-5 text-pink-500 mt-1 flex-shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm line-clamp-2">{post.caption || "(Sin texto)"}</p>
                                <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-muted-foreground">
                                  <span className="flex items-center gap-1"><ThumbsUp className="h-3 w-3" />{post.likeCount}</span>
                                  <span className="flex items-center gap-1"><MessageCircle className="h-3 w-3" />{post.commentsCount}</span>
                                  {post.reach ? <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{formatNumber(post.reach)}</span> : null}
                                  {post.saved ? <span className="flex items-center gap-1"><Bookmark className="h-3 w-3" />{post.saved}</span> : null}
                                  <span>{new Date(post.timestamp).toLocaleDateString("es")}</span>
                                </div>
                              </div>
                              <Badge variant="secondary" className="flex-shrink-0 text-xs">
                                {post.mediaType === "IMAGE" && <ImageIcon className="h-3 w-3 mr-1" />}
                                {post.mediaType === "VIDEO" && <Video className="h-3 w-3 mr-1" />}
                                {post.mediaType === "CAROUSEL_ALBUM" && <Layers className="h-3 w-3 mr-1" />}
                                {post.mediaType === "REEL" && <Play className="h-3 w-3 mr-1" />}
                                {post.mediaType}
                              </Badge>
                            </div>
                          ))}
                          {socialData?.facebook?.recentPosts?.map((post) => (
                            <div key={post.id} className="flex items-start gap-4 border-b pb-4 last:border-0">
                              <Facebook className="h-5 w-5 text-blue-500 mt-1 flex-shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm line-clamp-2">{post.message || "(Sin texto)"}</p>
                                <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-muted-foreground">
                                  <span className="flex items-center gap-1"><ThumbsUp className="h-3 w-3" />{post.likes}</span>
                                  <span className="flex items-center gap-1"><MessageCircle className="h-3 w-3" />{post.comments}</span>
                                  <span className="flex items-center gap-1"><Share2 className="h-3 w-3" />{post.shares}</span>
                                  {post.reach ? <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{formatNumber(post.reach)}</span> : null}
                                  <span>{new Date(post.createdTime).toLocaleDateString("es")}</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="audience" className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    {socialData?.instagram?.audienceDemographics && Object.keys(socialData.instagram.audienceDemographics.ageGender).length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base">Demografía Instagram</CardTitle>
                          <CardDescription>Distribución por edad y género</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {Object.entries(socialData.instagram.audienceDemographics.ageGender)
                              .sort((a, b) => b[1] - a[1])
                              .slice(0, 8)
                              .map(([key, value]) => (
                                <div key={key} className="space-y-1">
                                  <div className="flex justify-between text-sm">
                                    <span>{key.replace("_", " ")}</span>
                                    <span className="font-medium">{value}</span>
                                  </div>
                                  <Progress value={(value / Math.max(...Object.values(socialData.instagram!.audienceDemographics!.ageGender))) * 100} className="h-2" />
                                </div>
                              ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {socialData?.facebook?.topCities && socialData.facebook.topCities.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base flex items-center gap-2">
                            <MapPin className="h-4 w-4" />
                            Principales ciudades
                          </CardTitle>
                          <CardDescription>Distribución geográfica de fans</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {socialData.facebook.topCities.slice(0, 8).map((city, i) => (
                              <div key={city.city} className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-medium text-muted-foreground w-5">{i + 1}.</span>
                                  <span className="text-sm">{city.city}</span>
                                </div>
                                <Badge variant="secondary">{formatNumber(city.fans)}</Badge>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {socialData?.facebook?.topCountries && socialData.facebook.topCountries.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base flex items-center gap-2">
                            <Globe className="h-4 w-4" />
                            Principales países
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {socialData.facebook.topCountries.slice(0, 5).map((country) => (
                              <div key={country.country} className="space-y-1">
                                <div className="flex justify-between text-sm">
                                  <span>{country.country}</span>
                                  <span className="font-medium">{formatNumber(country.fans)}</span>
                                </div>
                                <Progress value={(country.fans / socialData.facebook!.topCountries[0].fans) * 100} className="h-2" />
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {socialData?.instagram?.audienceDemographics && Object.keys(socialData.instagram.audienceDemographics.cities).length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base flex items-center gap-2">
                            <MapPin className="h-4 w-4" />
                            Ciudades Instagram
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {Object.entries(socialData.instagram.audienceDemographics.cities)
                              .sort((a, b) => b[1] - a[1])
                              .slice(0, 6)
                              .map(([city, value], i) => (
                                <div key={city} className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium text-muted-foreground w-5">{i + 1}.</span>
                                    <span className="text-sm">{city}</span>
                                  </div>
                                  <Badge variant="secondary">{value}</Badge>
                                </div>
                              ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="timing" className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          Engagement por hora
                        </CardTitle>
                        <CardDescription>Mejores horas para publicar</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="h-[300px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={getHourlyChartData()}>
                              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                              <XAxis dataKey="hour" className="text-xs" interval={3} />
                              <YAxis className="text-xs" />
                              <Tooltip />
                              <Bar dataKey="instagram" name="Instagram" fill="#ec4899" radius={[4, 4, 0, 0]} />
                              <Bar dataKey="facebook" name="Facebook" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          Engagement por día
                        </CardTitle>
                        <CardDescription>Mejores días para publicar</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="h-[300px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={getDayOfWeekChartData()}>
                              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                              <XAxis dataKey="day" className="text-xs" />
                              <YAxis className="text-xs" />
                              <Tooltip />
                              <Bar dataKey="instagram" name="Instagram" fill="#ec4899" radius={[4, 4, 0, 0]} />
                              <Bar dataKey="facebook" name="Facebook" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Análisis de horarios óptimos</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid gap-4 md:grid-cols-2">
                        {socialData?.instagram && Object.keys(socialData.instagram.hourlyEngagement).length > 0 && (
                          <div className="space-y-2">
                            <h4 className="font-medium flex items-center gap-2"><Instagram className="h-4 w-4 text-pink-500" />Instagram</h4>
                            <p className="text-sm text-muted-foreground">
                              Mejores horas: {
                                Object.entries(socialData.instagram.hourlyEngagement)
                                  .sort((a, b) => b[1] - a[1])
                                  .slice(0, 3)
                                  .map(([h]) => `${h}:00`)
                                  .join(", ")
                              }
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Mejores días: {
                                Object.entries(socialData.instagram.dayOfWeekEngagement)
                                  .sort((a, b) => b[1] - a[1])
                                  .slice(0, 2)
                                  .map(([d]) => d.charAt(0).toUpperCase() + d.slice(1))
                                  .join(", ")
                              }
                            </p>
                          </div>
                        )}
                        {socialData?.facebook && Object.keys(socialData.facebook.hourlyEngagement).length > 0 && (
                          <div className="space-y-2">
                            <h4 className="font-medium flex items-center gap-2"><Facebook className="h-4 w-4 text-blue-500" />Facebook</h4>
                            <p className="text-sm text-muted-foreground">
                              Mejores horas: {
                                Object.entries(socialData.facebook.hourlyEngagement)
                                  .sort((a, b) => b[1] - a[1])
                                  .slice(0, 3)
                                  .map(([h]) => `${h}:00`)
                                  .join(", ")
                              }
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Mejores días: {
                                Object.entries(socialData.facebook.dayOfWeekEngagement)
                                  .sort((a, b) => b[1] - a[1])
                                  .slice(0, 2)
                                  .map(([d]) => d.charAt(0).toUpperCase() + d.slice(1))
                                  .join(", ")
                              }
                            </p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="actions" className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Card className="border-primary/30">
                      <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Clics al sitio web</CardTitle>
                        <Globe className="h-4 w-4 text-primary" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-3xl font-bold text-primary">{formatNumber(totalWebsiteClicks)}</div>
                        <div className="flex gap-2 mt-1 text-xs text-muted-foreground">
                          {socialData?.instagram && <span>IG: {socialData.instagram.websiteClicks}</span>}
                          {socialData?.facebook && <span>FB: {socialData.facebook.websiteClicks}</span>}
                        </div>
                      </CardContent>
                    </Card>

                    {socialData?.instagram && (
                      <>
                        <Card>
                          <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">Contactos por email</CardTitle>
                            <Mail className="h-4 w-4 text-muted-foreground" />
                          </CardHeader>
                          <CardContent>
                            <div className="text-3xl font-bold">{socialData.instagram.emailContacts}</div>
                          </CardContent>
                        </Card>

                        <Card>
                          <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">Clics a teléfono</CardTitle>
                            <Phone className="h-4 w-4 text-muted-foreground" />
                          </CardHeader>
                          <CardContent>
                            <div className="text-3xl font-bold">{socialData.instagram.phoneCallClicks}</div>
                          </CardContent>
                        </Card>

                        <Card>
                          <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">Cómo llegar</CardTitle>
                            <Navigation className="h-4 w-4 text-muted-foreground" />
                          </CardHeader>
                          <CardContent>
                            <div className="text-3xl font-bold">{socialData.instagram.getDirectionsClicks}</div>
                          </CardContent>
                        </Card>
                      </>
                    )}
                  </div>

                  {socialData?.facebook && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Acciones de Facebook</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid gap-4 md:grid-cols-4">
                          <div className="text-center p-4 rounded-lg bg-muted/50">
                            <Phone className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
                            <p className="text-2xl font-bold">{socialData.facebook.phoneClicks}</p>
                            <p className="text-xs text-muted-foreground">Clics a teléfono</p>
                          </div>
                          <div className="text-center p-4 rounded-lg bg-muted/50">
                            <Navigation className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
                            <p className="text-2xl font-bold">{socialData.facebook.directionsClicks}</p>
                            <p className="text-xs text-muted-foreground">Cómo llegar</p>
                          </div>
                          <div className="text-center p-4 rounded-lg bg-muted/50">
                            <Target className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
                            <p className="text-2xl font-bold">{socialData.facebook.ctaClicks}</p>
                            <p className="text-xs text-muted-foreground">Clics CTA</p>
                          </div>
                          <div className="text-center p-4 rounded-lg bg-muted/50">
                            <Play className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
                            <p className="text-2xl font-bold">{formatNumber(socialData.facebook.videoViews)}</p>
                            <p className="text-xs text-muted-foreground">Vistas de video</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>

                <TabsContent value="history" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <CardTitle>Histórico de métricas</CardTitle>
                          <CardDescription>Evolución de tus métricas en los últimos 30 días</CardDescription>
                        </div>
                        <Button 
                          onClick={() => saveSnapshot()} 
                          disabled={isSaving || !hasConnectedAccounts}
                          size="sm"
                          variant="outline"
                        >
                          {isSaving ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Guardando...
                            </>
                          ) : (
                            <>
                              <BarChart3 className="h-4 w-4 mr-2" />
                              Guardar snapshot
                            </>
                          )}
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {historyLoading ? (
                        <div className="flex items-center justify-center py-12">
                          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                        </div>
                      ) : history && (history.instagram.length > 0 || history.facebook.length > 0) ? (
                        <div className="space-y-6">
                          {/* Trends Summary */}
                          <div className="grid gap-4 sm:grid-cols-4">
                            <div className="p-4 rounded-lg border bg-card">
                              <div className="flex items-center gap-2 mb-2">
                                <Users className="h-4 w-4 text-muted-foreground" />
                                <span className="text-xs text-muted-foreground">Seguidores</span>
                              </div>
                              <div className="flex items-center gap-2">
                                {history.trends.followersGrowth >= 0 ? (
                                  <TrendingUp className="h-4 w-4 text-green-500" />
                                ) : (
                                  <TrendingDown className="h-4 w-4 text-red-500" />
                                )}
                                <span className={cn(
                                  "text-lg font-bold",
                                  history.trends.followersGrowth >= 0 ? "text-green-500" : "text-red-500"
                                )}>
                                  {history.trends.followersGrowth >= 0 ? "+" : ""}{history.trends.followersGrowth}%
                                </span>
                              </div>
                            </div>
                            <div className="p-4 rounded-lg border bg-card">
                              <div className="flex items-center gap-2 mb-2">
                                <Eye className="h-4 w-4 text-muted-foreground" />
                                <span className="text-xs text-muted-foreground">Alcance</span>
                              </div>
                              <div className="flex items-center gap-2">
                                {history.trends.reachGrowth >= 0 ? (
                                  <TrendingUp className="h-4 w-4 text-green-500" />
                                ) : (
                                  <TrendingDown className="h-4 w-4 text-red-500" />
                                )}
                                <span className={cn(
                                  "text-lg font-bold",
                                  history.trends.reachGrowth >= 0 ? "text-green-500" : "text-red-500"
                                )}>
                                  {history.trends.reachGrowth >= 0 ? "+" : ""}{history.trends.reachGrowth}%
                                </span>
                              </div>
                            </div>
                            <div className="p-4 rounded-lg border bg-card">
                              <div className="flex items-center gap-2 mb-2">
                                <Heart className="h-4 w-4 text-muted-foreground" />
                                <span className="text-xs text-muted-foreground">Engagement</span>
                              </div>
                              <div className="flex items-center gap-2">
                                {history.trends.engagementGrowth >= 0 ? (
                                  <TrendingUp className="h-4 w-4 text-green-500" />
                                ) : (
                                  <TrendingDown className="h-4 w-4 text-red-500" />
                                )}
                                <span className={cn(
                                  "text-lg font-bold",
                                  history.trends.engagementGrowth >= 0 ? "text-green-500" : "text-red-500"
                                )}>
                                  {history.trends.engagementGrowth >= 0 ? "+" : ""}{history.trends.engagementGrowth}%
                                </span>
                              </div>
                            </div>
                            <div className="p-4 rounded-lg border bg-card border-primary/30">
                              <div className="flex items-center gap-2 mb-2">
                                <Globe className="h-4 w-4 text-primary" />
                                <span className="text-xs text-muted-foreground">Clics web</span>
                              </div>
                              <div className="flex items-center gap-2">
                                {history.trends.websiteClicksGrowth >= 0 ? (
                                  <TrendingUp className="h-4 w-4 text-green-500" />
                                ) : (
                                  <TrendingDown className="h-4 w-4 text-red-500" />
                                )}
                                <span className={cn(
                                  "text-lg font-bold",
                                  history.trends.websiteClicksGrowth >= 0 ? "text-green-500" : "text-red-500"
                                )}>
                                  {history.trends.websiteClicksGrowth >= 0 ? "+" : ""}{history.trends.websiteClicksGrowth}%
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Instagram History Chart */}
                          {history.instagram.length > 0 && (
                            <div>
                              <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                                <Instagram className="h-4 w-4 text-pink-500" />
                                Evolución Instagram
                              </h4>
                              <div className="h-[250px]">
                                <ResponsiveContainer width="100%" height="100%">
                                  <AreaChart data={history.instagram}>
                                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                    <XAxis dataKey="date" className="text-xs" tickFormatter={(v) => v.slice(5)} />
                                    <YAxis className="text-xs" />
                                    <Tooltip />
                                    <Area type="monotone" dataKey="followers" name="Seguidores" stroke="#ec4899" fill="#ec4899" fillOpacity={0.2} />
                                    <Area type="monotone" dataKey="reach" name="Alcance" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.2} />
                                  </AreaChart>
                                </ResponsiveContainer>
                              </div>
                            </div>
                          )}

                          {/* Facebook History Chart */}
                          {history.facebook.length > 0 && (
                            <div>
                              <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                                <Facebook className="h-4 w-4 text-blue-500" />
                                Evolución Facebook
                              </h4>
                              <div className="h-[250px]">
                                <ResponsiveContainer width="100%" height="100%">
                                  <AreaChart data={history.facebook}>
                                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                    <XAxis dataKey="date" className="text-xs" tickFormatter={(v) => v.slice(5)} />
                                    <YAxis className="text-xs" />
                                    <Tooltip />
                                    <Area type="monotone" dataKey="pageFollowers" name="Seguidores" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.2} />
                                    <Area type="monotone" dataKey="pageImpressions" name="Impresiones" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.2} />
                                  </AreaChart>
                                </ResponsiveContainer>
                              </div>
                            </div>
                          )}

                          {/* Website Clicks History */}
                          {(history.instagram.length > 0 || history.facebook.length > 0) && (
                            <div>
                              <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                                <Globe className="h-4 w-4 text-primary" />
                                Clics al sitio web
                              </h4>
                              <div className="h-[200px]">
                                <ResponsiveContainer width="100%" height="100%">
                                  <BarChart data={(() => {
                                    const dateMap = new Map<string, { date: string; instagram: number; facebook: number }>();
                                    history.instagram.forEach(ig => {
                                      dateMap.set(ig.date, { date: ig.date, instagram: ig.websiteClicks, facebook: 0 });
                                    });
                                    history.facebook.forEach(fb => {
                                      const existing = dateMap.get(fb.date);
                                      if (existing) {
                                        existing.facebook = fb.websiteClicks;
                                      } else {
                                        dateMap.set(fb.date, { date: fb.date, instagram: 0, facebook: fb.websiteClicks });
                                      }
                                    });
                                    return Array.from(dateMap.values()).sort((a, b) => a.date.localeCompare(b.date));
                                  })()}>
                                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                    <XAxis dataKey="date" className="text-xs" tickFormatter={(v) => v.slice(5)} />
                                    <YAxis className="text-xs" />
                                    <Tooltip />
                                    <Bar dataKey="instagram" name="Instagram" fill="#ec4899" />
                                    <Bar dataKey="facebook" name="Facebook" fill="#3b82f6" />
                                  </BarChart>
                                </ResponsiveContainer>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-center py-12">
                          <BarChart3 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                          <h4 className="font-medium mb-2">Sin datos históricos</h4>
                          <p className="text-sm text-muted-foreground mb-4">
                            Guarda snapshots periódicos para ver la evolución de tus métricas
                          </p>
                          {hasConnectedAccounts && (
                            <Button onClick={() => saveSnapshot()} disabled={isSaving}>
                              {isSaving ? "Guardando..." : "Guardar primer snapshot"}
                            </Button>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Tab Rendimiento */}
                <TabsContent value="performance" className="space-y-4">
                  <PerformanceInsights />
                </TabsContent>
              </Tabs>

              {/* AI Analysis Section */}
              <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Sparkles className="h-5 w-5 text-primary" />
                        Análisis Inteligente
                      </CardTitle>
                      <CardDescription>
                        {aiAnalysis ? "Análisis generado por IA basado en tus métricas" : "Obtén recomendaciones personalizadas con IA"}
                      </CardDescription>
                    </div>
                    {hasConnectedAccounts && (
                      <Button 
                        onClick={handleAIAnalysis} 
                        disabled={isAnalyzing || !socialData}
                        size="sm"
                        className="w-full sm:w-auto"
                      >
                        {isAnalyzing ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Analizando...
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-4 w-4 mr-2" />
                            {aiAnalysis ? "Actualizar análisis" : "Analizar con IA"}
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {aiError && (
                    <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                      {aiError}
                    </div>
                  )}

                  {aiAnalysis ? (
                    <div className="space-y-6">
                      {/* AI Summary */}
                      <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                        <h4 className="font-semibold text-sm mb-2">Resumen ejecutivo</h4>
                        <p className="text-sm text-muted-foreground">{aiAnalysis.summary}</p>
                      </div>

                      {/* Insights Grid */}
                      <div className="grid gap-4 sm:grid-cols-3">
                        <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
                          <h5 className="font-medium text-sm text-green-700 dark:text-green-400 mb-2">Fortalezas</h5>
                          <ul className="space-y-1">
                            {aiAnalysis.insights.strengths.map((s, i) => (
                              <li key={i} className="text-xs text-green-600 dark:text-green-400">• {s}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
                          <h5 className="font-medium text-sm text-blue-700 dark:text-blue-400 mb-2">Oportunidades</h5>
                          <ul className="space-y-1">
                            {aiAnalysis.insights.opportunities.map((o, i) => (
                              <li key={i} className="text-xs text-blue-600 dark:text-blue-400">• {o}</li>
                            ))}
                          </ul>
                        </div>
                        {aiAnalysis.insights.concerns.length > 0 && (
                          <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                            <h5 className="font-medium text-sm text-amber-700 dark:text-amber-400 mb-2">Áreas de atención</h5>
                            <ul className="space-y-1">
                              {aiAnalysis.insights.concerns.map((c, i) => (
                                <li key={i} className="text-xs text-amber-600 dark:text-amber-400">• {c}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      {/* Best Posting Times */}
                      {aiAnalysis.bestPostingTimes && (
                        <div className="p-4 rounded-lg border bg-muted/30">
                          <h4 className="font-semibold text-sm mb-3 flex items-center gap-2">
                            <Clock className="h-4 w-4 text-primary" />
                            Mejores momentos para publicar
                          </h4>
                          <div className="flex flex-wrap gap-4">
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">Días recomendados:</p>
                              <div className="flex flex-wrap gap-1">
                                {aiAnalysis.bestPostingTimes.days.map((day, i) => (
                                  <Badge key={i} variant="secondary" className="capitalize">{day}</Badge>
                                ))}
                              </div>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">Horas recomendadas:</p>
                              <div className="flex flex-wrap gap-1">
                                {aiAnalysis.bestPostingTimes.hours.map((hour, i) => (
                                  <Badge key={i} variant="outline">{hour}</Badge>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* AI Recommendations */}
                      <div>
                        <h4 className="font-semibold text-sm mb-3">Acciones recomendadas</h4>
                        <div className="grid gap-4 md:grid-cols-2">
                          {aiAnalysis.recommendations.map((rec, i) => (
                            <div key={i} className="p-4 rounded-lg border bg-card">
                              <div className="flex items-start gap-3">
                                <div className={cn(
                                  "flex h-8 w-8 items-center justify-center rounded-lg flex-shrink-0 text-xs font-bold",
                                  rec.priority === "alta" ? "bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-400" :
                                  rec.priority === "media" ? "bg-amber-100 text-amber-600 dark:bg-amber-900 dark:text-amber-400" :
                                  "bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-400"
                                )}>
                                  {i + 1}
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h5 className="font-medium text-sm">{rec.title}</h5>
                                    <Badge variant={rec.priority === "alta" ? "destructive" : rec.priority === "media" ? "default" : "secondary"} className="text-[10px] px-1.5">
                                      {rec.priority}
                                    </Badge>
                                    <Badge variant="outline" className="text-[10px] px-1.5 capitalize">
                                      {rec.category}
                                    </Badge>
                                  </div>
                                  <p className="text-xs text-muted-foreground mt-1">{rec.description}</p>
                                  {rec.actionItems.length > 0 && (
                                    <ul className="mt-2 space-y-1">
                                      {rec.actionItems.map((action, j) => (
                                        <li key={j} className="text-xs text-muted-foreground flex items-start gap-1">
                                          <span className="text-primary mt-0.5">→</span>
                                          {action}
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Fallback to rule-based recommendations */
                    recommendations.length > 0 ? (
                      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {recommendations.map((rec, i) => {
                          const Icon = rec.icon
                          return (
                            <div key={i} className="p-4 rounded-lg border bg-card">
                              <div className="flex items-start gap-3">
                                <div className={cn(
                                  "flex h-8 w-8 items-center justify-center rounded-lg flex-shrink-0",
                                  rec.priority === "alta" ? "bg-red-100 text-red-600" :
                                  rec.priority === "media" ? "bg-amber-100 text-amber-600" :
                                  "bg-blue-100 text-blue-600"
                                )}>
                                  <Icon className="h-4 w-4" />
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <h4 className="font-medium text-sm">{rec.title}</h4>
                                    <Badge variant={rec.priority === "alta" ? "destructive" : rec.priority === "media" ? "default" : "secondary"} className="text-[10px] px-1.5">
                                      {rec.priority}
                                    </Badge>
                                  </div>
                                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{rec.description}</p>
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <p className="text-center text-muted-foreground py-8">
                        Conecta tus redes sociales para recibir recomendaciones personalizadas
                      </p>
                    )
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </AppLayout>
    </AuthGuard>
  )
}
