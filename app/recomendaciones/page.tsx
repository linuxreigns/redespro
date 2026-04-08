"use client"


import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Sparkles, TrendingUp, Clock, Target, AlertCircle, Loader2, RefreshCw, CheckCircle2, Calendar, Lightbulb, Eye, Zap, Users } from "lucide-react"
import { useState, useEffect } from "react"
import { useToast } from "@/hooks/use-toast"
import { useSocialInsights } from "@/hooks/use-social-insights"
import { useAIRecommendations } from "@/hooks/use-ai-recommendations"
import Link from "next/link"

// Force dynamic rendering (requires providers)
export const dynamic = 'force-dynamic';


const categoryIcons: Record<string, any> = {
  engagement: TrendingUp,
  reach: Users,
  website: Zap,
  content: Lightbulb,
  timing: Clock,
  stories: Eye,
}

const priorityColors: Record<string, string> = {
  alta: "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800",
  media: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
  baja: "bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800",
}

export default function RecomendacionesPage() {
  const [appliedRecommendations, setAppliedRecommendations] = useState<number[]>([])
  const [applyingIndex, setApplyingIndex] = useState<number | null>(null)
  const { toast } = useToast()
  const { 
    data: socialData, 
    isLoading: isSocialLoading, 
    hasConnectedAccounts 
  } = useSocialInsights()
  
  const {
    analysis,
    isGenerating,
    error,
    generateRecommendations,
    applyRecommendation,
  } = useAIRecommendations()

  useEffect(() => {
    if (hasConnectedAccounts && socialData && !analysis && !isGenerating) {
      generateRecommendations(socialData)
    }
  }, [hasConnectedAccounts, socialData, analysis, isGenerating, generateRecommendations])

  const handleApply = async (index: number) => {
    if (!analysis?.recommendations[index]) return
    
    setApplyingIndex(index)
    const rec = analysis.recommendations[index]
    
    const result = await applyRecommendation(rec)
    
    if (result.success) {
      setAppliedRecommendations([...appliedRecommendations, index])
      toast({
        title: "Post programado exitosamente",
        description: "Ve al Calendario para ver y editar tu post programado.",
      })
    } else {
      toast({
        title: "Error al aplicar",
        description: "No se pudo crear el post. Intenta de nuevo.",
        variant: "destructive",
      })
    }
    
    setApplyingIndex(null)
  }

  const isLoading = isSocialLoading || isGenerating

  return (
    <AuthGuard>
      <AppLayout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-8 w-8 text-primary" />
                <h1 className="text-3xl font-bold text-balance">Community Manager IA</h1>
              </div>
              <p className="mt-2 text-muted-foreground leading-relaxed">
                Análisis experto de tus redes con acciones listas para aplicar.
              </p>
            </div>
            
            {hasConnectedAccounts && socialData && (
              <Button 
                onClick={() => generateRecommendations(socialData)} 
                disabled={isGenerating}
                variant="outline"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analizando...
                  </>
                ) : (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Nuevo análisis
                  </>
                )}
              </Button>
            )}
          </div>

          {!hasConnectedAccounts && !isSocialLoading && (
            <Card className="border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950">
              <CardContent className="flex items-center gap-4 py-4">
                <AlertCircle className="h-5 w-5 text-amber-600" />
                <div className="flex-1">
                  <p className="font-medium text-amber-900 dark:text-amber-100">Conecta tus redes sociales</p>
                  <p className="text-sm text-amber-700 dark:text-amber-300">
                    Para recibir recomendaciones personalizadas basadas en tus datos reales.
                  </p>
                </div>
                <Button asChild variant="outline">
                  <Link href="/conectar-redes">Conectar</Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {error && (
            <Card className="border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950">
              <CardContent className="flex items-center gap-4 py-4">
                <AlertCircle className="h-5 w-5 text-red-600" />
                <p className="text-red-700 dark:text-red-300">{error}</p>
              </CardContent>
            </Card>
          )}

          {isLoading && (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
              <p className="text-muted-foreground">
                {isGenerating ? "Analizando tus métricas con IA..." : "Cargando datos..."}
              </p>
            </div>
          )}

          {!isLoading && analysis && (
            <>
              <Card className="bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
                <CardContent className="py-6">
                  <h2 className="text-lg font-semibold mb-2">Resumen Ejecutivo</h2>
                  <p className="text-muted-foreground leading-relaxed">{analysis.summary}</p>
                  
                  {analysis.bestPostingTimes && (
                    <div className="mt-4 flex flex-wrap gap-4">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-primary" />
                        <span className="text-sm">
                          <strong>Mejores días:</strong> {analysis.bestPostingTimes.days.join(", ")}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-primary" />
                        <span className="text-sm">
                          <strong>Mejores horas:</strong> {analysis.bestPostingTimes.hours.join(", ")}
                        </span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {analysis.insights && (
                <div className="grid gap-4 md:grid-cols-3">
                  {analysis.insights.strengths?.length > 0 && (
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-green-600 flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4" />
                          Fortalezas
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-1 text-sm">
                          {analysis.insights.strengths.map((s, i) => (
                            <li key={i} className="text-muted-foreground">{s}</li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  )}
                  
                  {analysis.insights.opportunities?.length > 0 && (
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-blue-600 flex items-center gap-2">
                          <Target className="h-4 w-4" />
                          Oportunidades
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-1 text-sm">
                          {analysis.insights.opportunities.map((o, i) => (
                            <li key={i} className="text-muted-foreground">{o}</li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  )}
                  
                  {analysis.insights.concerns?.length > 0 && (
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-amber-600 flex items-center gap-2">
                          <AlertCircle className="h-4 w-4" />
                          Puntos a mejorar
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-1 text-sm">
                          {analysis.insights.concerns.map((c, i) => (
                            <li key={i} className="text-muted-foreground">{c}</li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              <div className="space-y-4">
                <h2 className="text-xl font-semibold">Acciones Recomendadas</h2>
                
                <div className="grid gap-4">
                  {analysis.recommendations.map((rec, index) => {
                    const Icon = categoryIcons[rec.category] || Lightbulb
                    const isApplied = appliedRecommendations.includes(index)
                    const isApplying = applyingIndex === index
                    const hasSuggestedContent = !!rec.suggestedAction?.suggestedContent

                    return (
                      <Card key={index} className={`transition-all hover:shadow-md ${isApplied ? 'opacity-75 bg-muted/50' : ''}`}>
                        <CardHeader>
                          <div className="flex items-start gap-4">
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                              <Icon className="h-6 w-6 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 mb-2">
                                <CardTitle className="text-lg leading-snug">{rec.title}</CardTitle>
                                <Badge variant="outline" className={priorityColors[rec.priority]}>
                                  Prioridad {rec.priority}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground leading-relaxed">{rec.description}</p>
                              
                              {rec.actionItems?.length > 0 && (
                                <div className="mt-3">
                                  <p className="text-xs font-medium text-muted-foreground mb-1">Pasos a seguir:</p>
                                  <ul className="text-sm space-y-1">
                                    {rec.actionItems.map((item, i) => (
                                      <li key={i} className="flex items-start gap-2">
                                        <span className="text-primary">•</span>
                                        <span className="text-muted-foreground">{item}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {hasSuggestedContent && (
                                <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                                  <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
                                    <Sparkles className="h-3 w-3" />
                                    Contenido sugerido por IA:
                                  </p>
                                  <p className="text-sm whitespace-pre-wrap">{rec.suggestedAction?.suggestedContent}</p>
                                  {rec.suggestedAction?.suggestedTime && (
                                    <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                                      <Clock className="h-3 w-3" />
                                      Hora sugerida: {rec.suggestedAction.suggestedTime}
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </CardHeader>
                        
                        {hasSuggestedContent && (
                          <CardContent className="pt-0">
                            <div className="flex flex-col sm:flex-row gap-2">
                              <Button 
                                onClick={() => handleApply(index)} 
                                disabled={isApplied || isApplying}
                                className="sm:w-auto"
                              >
                                {isApplying ? (
                                  <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Aplicando...
                                  </>
                                ) : isApplied ? (
                                  <>
                                    <CheckCircle2 className="mr-2 h-4 w-4" />
                                    Post programado
                                  </>
                                ) : (
                                  <>
                                    <Calendar className="mr-2 h-4 w-4" />
                                    Programar este post
                                  </>
                                )}
                              </Button>
                              
                              {isApplied && (
                                <Button variant="outline" asChild>
                                  <Link href="/calendario">Ver en Calendario</Link>
                                </Button>
                              )}
                            </div>
                          </CardContent>
                        )}
                      </Card>
                    )
                  })}
                </div>
              </div>
            </>
          )}

          {!isLoading && !analysis && hasConnectedAccounts && socialData && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 space-y-4">
                <Sparkles className="h-12 w-12 text-muted-foreground" />
                <p className="text-muted-foreground text-center">
                  Haz clic en "Nuevo análisis" para generar recomendaciones personalizadas con IA.
                </p>
                <Button onClick={() => generateRecommendations(socialData)}>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generar recomendaciones
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </AppLayout>
    </AuthGuard>
  )
}
