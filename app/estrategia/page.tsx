"use client"

// Force dynamic rendering (requires providers)
export const dynamic = 'force-dynamic';

import { useState } from "react";
import { AppLayout } from "@/components/app-layout";
import { AuthGuard } from "@/components/auth-guard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Target,
  Calendar,
  Clock,
  Hash,
  Sparkles,
  RefreshCw,
  Edit,
  Save,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  BookOpen,
  Lightbulb,
} from "lucide-react";
import { useStrategy } from "@/hooks/use-strategy";
import { useOnboarding } from "@/lib/onboarding-context";
import { OptimizationRecommendations } from "@/components/optimization-recommendations";
import { toast } from "sonner";
import { csrfFetch } from "@/hooks/use-csrf";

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

export default function EstrategiaPage() {
  const { strategy, profile, isLoading, generateStrategy, hasActiveStrategy, refreshStrategy } = useStrategy();
  const { data: onboardingData } = useOnboarding();
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState("pilares");

  const getActiveProfileContext = async (): Promise<ActiveProfileContextResponse | null> => {
    try {
      const response = await fetch(`/api/profile-context/active?_ts=${Date.now()}`, {
        credentials: "include",
        cache: "no-store",
      });
      if (!response.ok) return null;
      return (await response.json()) as ActiveProfileContextResponse;
    } catch {
      return null;
    }
  };

  const handleGenerateStrategy = async () => {
    setIsGenerating(true);
    try {
      const activeContext = await getActiveProfileContext();
      const ctx = activeContext?.context;
      const activePageName = activeContext?.activeProfile?.pageName;
      const onboardingProfile = onboardingData?.businessProfile;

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
      });
      toast.success("Estrategia generada exitosamente");
      await refreshStrategy();
    } catch (error) {
      toast.error("Error al generar estrategia");
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerateStrategy = async () => {
    if (!strategy) return;
    
    setIsGenerating(true);
    try {
      // Aquí iría una llamada para regenerar con actualizaciones
      toast.info("Funcionalidad de regeneración en desarrollo");
    } catch (error) {
      toast.error("Error al regenerar estrategia");
    } finally {
      setIsGenerating(false);
    }
  };

  const formatHour = (hour: number) => {
    const ampm = hour >= 12 ? "PM" : "AM";
    const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
    return `${displayHour} ${ampm}`;
  };

  const daysMap: Record<string, string> = {
    lunes: "Lunes",
    martes: "Martes",
    miércoles: "Miércoles",
    jueves: "Jueves",
    viernes: "Viernes",
    sábado: "Sábado",
    domingo: "Domingo",
  };

  if (isLoading) {
    return (
      <AuthGuard>
        <AppLayout>
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground">Cargando estrategia...</span>
          </div>
        </AppLayout>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <AppLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold">Estrategia de Contenido</h1>
              <p className="text-muted-foreground">
                Tu plan estratégico para maximizar el impacto en redes sociales
              </p>
            </div>
            <div className="flex gap-2">
              {hasActiveStrategy && (
                <Button
                  variant="outline"
                  onClick={handleRegenerateStrategy}
                  disabled={isGenerating}
                >
                  <RefreshCw className={cn("h-4 w-4 mr-2", isGenerating && "animate-spin")} />
                  Actualizar
                </Button>
              )}
            </div>
          </div>

          {/* Sin estrategia */}
          {!hasActiveStrategy && !strategy && (
            <Card className="border-dashed border-2 border-purple-300 bg-purple-50/30">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Sparkles className="h-6 w-6 text-purple-600" />
                  <CardTitle>Genera tu Estrategia con IA</CardTitle>
                </div>
                <CardDescription>
                  Nuestro agente estratega analizará tu negocio y creará un plan personalizado
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-100">
                      <Target className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <h4 className="font-medium">Pilares de Contenido</h4>
                      <p className="text-sm text-muted-foreground">
                        3-5 temas principales que definen tu contenido
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-100">
                      <Clock className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <h4 className="font-medium">Mejores Horarios</h4>
                      <p className="text-sm text-muted-foreground">
                        Cuándo publicar para máximo engagement
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-100">
                      <Hash className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <h4 className="font-medium">Estrategia de Hashtags</h4>
                      <p className="text-sm text-muted-foreground">
                        Hashtags específicos para tu ubicación e industria
                      </p>
                    </div>
                  </div>
                </div>
                <Button onClick={handleGenerateStrategy} disabled={isGenerating} className="w-full md:w-auto">
                  {isGenerating ? (
                    <>
                      <Sparkles className="h-4 w-4 mr-2 animate-spin" />
                      Generando Estrategia...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Generar Estrategia con IA
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Con estrategia */}
          {strategy && (
            <>
              {/* Status Banner */}
              <Card className={cn("border-2", strategy.status === "active" ? "border-green-200 bg-green-50/30" : "border-amber-200 bg-amber-50/30")}>
                <CardContent className="flex items-center justify-between py-4">
                  <div className="flex items-center gap-3">
                    {strategy.status === "active" ? (
                      <>
                        <CheckCircle2 className="h-6 w-6 text-green-600" />
                        <div>
                          <p className="font-medium text-green-800">Estrategia Activa</p>
                          <p className="text-sm text-green-700">
                            Versión {strategy.version} • Generada el {new Date(strategy.generatedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-6 w-6 text-amber-600" />
                        <div>
                          <p className="font-medium text-amber-800">Estrategia en Borrador</p>
                          <p className="text-sm text-amber-700">
                            Revisa y activa tu estrategia para comenzar
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                  <Badge variant={strategy.status === "active" ? "default" : "secondary"} className="bg-purple-600">
                    {strategy.status}
                  </Badge>
                </CardContent>
              </Card>

              {/* Tabs de Contenido */}
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-5">
                  <TabsTrigger value="pilares">Pilares</TabsTrigger>
                  <TabsTrigger value="horarios">Horarios</TabsTrigger>
                  <TabsTrigger value="hashtags">Hashtags</TabsTrigger>
                  <TabsTrigger value="guias">Guías</TabsTrigger>
                  <TabsTrigger value="optimizacion">Optimización</TabsTrigger>
                </TabsList>

                {/* Tab Pilares */}
                <TabsContent value="pilares" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <div className="flex items-center gap-2">
                        <Target className="h-5 w-5 text-purple-600" />
                        <CardTitle>Pilares de Contenido</CardTitle>
                      </div>
                      <CardDescription>
                        Los {strategy.pillars.length} temas principales que deben dominar tu contenido
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {strategy.pillars.map((pillar, index) => (
                        <div key={pillar.id} className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 text-purple-700 font-bold text-sm">
                                {index + 1}
                              </div>
                              <div>
                                <h4 className="font-semibold">{pillar.name}</h4>
                                <p className="text-sm text-muted-foreground">{pillar.description}</p>
                              </div>
                            </div>
                            <Badge variant="outline">{pillar.targetPercentage}% del contenido</Badge>
                          </div>
                          <Progress value={pillar.targetPercentage} className="h-2" />
                          
                          <div className="grid gap-2 md:grid-cols-2">
                            <div>
                              <h5 className="text-xs font-medium mb-1">Tipos de contenido:</h5>
                              <div className="flex flex-wrap gap-1">
                                {pillar.contentTypes.map((type) => (
                                  <Badge key={type} variant="secondary" className="text-xs">
                                    {type}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                            <div>
                              <h5 className="text-xs font-medium mb-1">Temas específicos:</h5>
                              <div className="flex flex-wrap gap-1">
                                {pillar.topics.slice(0, 5).map((topic) => (
                                  <Badge key={topic} variant="outline" className="text-xs">
                                    {topic}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </div>

                          {pillar.examples.length > 0 && (
                            <div className="bg-muted/50 rounded-lg p-3">
                              <h5 className="text-xs font-medium mb-2 flex items-center gap-1">
                                <Lightbulb className="h-3 w-3" />
                                Ejemplo de post:
                              </h5>
                              <p className="text-sm text-muted-foreground">{pillar.examples[0]}</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Tab Horarios */}
                <TabsContent value="horarios" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <div className="flex items-center gap-2">
                        <Clock className="h-5 w-5 text-purple-600" />
                        <CardTitle>Mejores Horarios para Publicar</CardTitle>
                      </div>
                      <CardDescription>
                        Basado en tu audiencia y ubicación ({strategy.bestPostingTimes.timezone})
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <h4 className="font-medium mb-2">Días óptimos</h4>
                          <div className="flex flex-wrap gap-2">
                            {strategy.bestPostingTimes.days.map((day) => (
                              <Badge key={day} variant="outline" className="text-sm">
                                {daysMap[day] || day}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <div>
                          <h4 className="font-medium mb-2">Horas óptimas</h4>
                          <div className="flex flex-wrap gap-2">
                            {strategy.bestPostingTimes.hours.map((hour) => (
                              <Badge key={hour} variant="secondary" className="bg-purple-100 text-purple-700">
                                {formatHour(hour)}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                      
                      {strategy.bestPostingTimes.reasoning && (
                        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                          <h4 className="font-medium text-purple-800 mb-2 flex items-center gap-2">
                            <TrendingUp className="h-4 w-4" />
                            Por qué estos horarios:
                          </h4>
                          <p className="text-sm text-purple-700">{strategy.bestPostingTimes.reasoning}</p>
                        </div>
                      )}

                      <div className="border-t pt-4">
                        <h4 className="font-medium mb-2">Frecuencia sugerida</h4>
                        <div className="flex items-center gap-3">
                          <Calendar className="h-5 w-5 text-muted-foreground" />
                          <span className="text-2xl font-bold">{strategy.postingFrequency}</span>
                          <span className="text-muted-foreground">posts por semana</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Tab Hashtags */}
                <TabsContent value="hashtags" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <div className="flex items-center gap-2">
                        <Hash className="h-5 w-5 text-purple-600" />
                        <CardTitle>Estrategia de Hashtags</CardTitle>
                      </div>
                      <CardDescription>
                        Máximo {strategy.hashtagStrategy.maxPerPost} hashtags por post • Estrategia {strategy.hashtagStrategy.strategy}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <h4 className="text-sm font-medium mb-2">Ubicación:</h4>
                        <div className="flex flex-wrap gap-1">
                          {strategy.hashtagStrategy.locationHashtags.map((tag) => (
                            <Badge key={tag} variant="outline" className="font-mono">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium mb-2">Industria:</h4>
                        <div className="flex flex-wrap gap-1">
                          {strategy.hashtagStrategy.industryHashtags.map((tag) => (
                            <Badge key={tag} variant="outline" className="font-mono">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      {strategy.hashtagStrategy.brandedHashtags.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium mb-2">Marca:</h4>
                          <div className="flex flex-wrap gap-1">
                            {strategy.hashtagStrategy.brandedHashtags.map((tag) => (
                              <Badge key={tag} variant="secondary" className="font-mono bg-purple-100 text-purple-700">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Tab Guías */}
                <TabsContent value="guias" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <div className="flex items-center gap-2">
                        <BookOpen className="h-5 w-5 text-purple-600" />
                        <CardTitle>Guías de Estilo y Tono</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <h4 className="font-medium mb-2">Tono de voz</h4>
                        <div className="bg-muted/50 rounded-lg p-4">
                          <p className="text-sm">{strategy.toneGuidelines || "No especificado"}</p>
                        </div>
                      </div>
                      <div>
                        <h4 className="font-medium mb-2">Guías visuales</h4>
                        <div className="bg-muted/50 rounded-lg p-4">
                          <p className="text-sm">{strategy.visualGuidelines || "No especificado"}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Tab Optimización */}
                <TabsContent value="optimizacion" className="space-y-4">
                  <OptimizationRecommendations />
                </TabsContent>
              </Tabs>
            </>
          )}
        </div>
      </AppLayout>
    </AuthGuard>
  );
}

function cn(...classes: (string | undefined | null | false)[]) {
  return classes.filter(Boolean).join(" ");
}
