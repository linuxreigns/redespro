"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  Target,
  Sparkles,
  Loader2,
  RefreshCw,
  ArrowRight,
  Zap,
  Clock,
  BarChart3,
} from "lucide-react";
import { useOptimizer, type OptimizationReport } from "@/hooks/use-optimizer";
import { toast } from "sonner";

interface OptimizationRecommendationsProps {
  onOptimizationComplete?: (report: OptimizationReport) => void;
}

export function OptimizationRecommendations({ onOptimizationComplete }: OptimizationRecommendationsProps) {
  const { optimization, isOptimizing, analyzeOptimization, applyOptimization, isLoading, error } = useOptimizer();
  const [isApplying, setIsApplying] = useState(false);

  const handleAnalyze = async () => {
    const result = await analyzeOptimization(30);
    if (result && onOptimizationComplete) {
      onOptimizationComplete(result);
    }
  };

  const handleApply = async () => {
    if (!optimization) return;

    setIsApplying(true);
    try {
      const result = await applyOptimization();
      if (result.success) {
        toast.success("Optimización aplicada exitosamente");
        if (result.newStrategyId) {
          toast.info("Nueva estrategia creada");
        }
      } else {
        toast.error("Error al aplicar optimización");
      }
    } catch (err) {
      toast.error("Error al aplicar optimización");
    } finally {
      setIsApplying(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 70) return "text-green-600";
    if (score >= 40) return "text-yellow-600";
    return "text-red-600";
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case "high":
        return <AlertTriangle className="h-4 w-4 text-red-600" />;
      case "medium":
        return <Target className="h-4 w-4 text-yellow-600" />;
      default:
        return <Lightbulb className="h-4 w-4 text-blue-600" />;
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "strategy":
        return <Target className="h-3 w-3" />;
      case "content":
        return <BarChart3 className="h-3 w-3" />;
      case "timing":
        return <Clock className="h-3 w-3" />;
      case "frequency":
        return <RefreshCw className="h-3 w-3" />;
      default:
        return <Sparkles className="h-3 w-3" />;
    }
  };

  if (!optimization) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-600" />
            <CardTitle>Optimización de Estrategia</CardTitle>
          </div>
          <CardDescription>
            Analiza tus resultados y obtén recomendaciones de optimización
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <Zap className="h-5 w-5 text-purple-500" />
            <p>
              El agente analizará tus aprendizajes y generará recomendaciones accionables.
            </p>
          </div>
          <Button onClick={handleAnalyze} disabled={isOptimizing} className="w-full">
            {isOptimizing ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Analizando...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Analizar Optimizaciones
              </>
            )}
          </Button>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Score Card */}
      <Card className="border-purple-200 bg-gradient-to-br from-purple-50/50 to-white">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-purple-600" />
              <CardTitle>Potencial de Optimización</CardTitle>
            </div>
            <Button variant="ghost" size="sm" onClick={() => { handleAnalyze(); }}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Actualizar
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className={`text-4xl font-bold ${getScoreColor(optimization.score)}`}>
                {optimization.score}/100
              </div>
              <p className="text-sm text-muted-foreground">
                {optimization.score >= 70 ? "Alto potencial" : optimization.score >= 40 ? "Potencial moderado" : "Potencial bajo"}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium">Resumen</p>
              <p className="text-xs text-muted-foreground max-w-[200px]">{optimization.summary}</p>
            </div>
          </div>
          <Progress value={optimization.score} className="h-3" />
        </CardContent>
      </Card>

      {/* Quick Wins */}
      {optimization.quickWins.length > 0 && (
        <Card className="border-green-200">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-green-600" />
              <CardTitle>Quick Wins ({optimization.quickWins.length})</CardTitle>
            </div>
            <CardDescription>
              Acciones de alto impacto que puedes aplicar inmediatamente
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {optimization.quickWins.map((rec) => (
              <div
                key={rec.id}
                className="p-4 rounded-lg border bg-green-50/30 border-green-200"
              >
                <div className="flex items-start gap-3">
                  {getPriorityIcon(rec.priority)}
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium text-sm">{rec.title}</h4>
                      <Badge variant="outline" className="text-xs border-green-300 text-green-700">
                        {rec.category}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{rec.description}</p>
                    <div className="flex items-center gap-2 text-xs">
                      <ArrowRight className="h-3 w-3 text-green-600" />
                      <span className="text-green-700 font-medium">{rec.recommendedChange}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Impacto esperado: {rec.expectedImpact}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>Confianza: {rec.confidence}%</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Ajustes de Estrategia */}
      {optimization.strategyAdjustment && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5 text-blue-600" />
              <CardTitle>Ajustes de Estrategia Sugeridos</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Pilares */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium">Ajustes de Pilares</h4>
              {optimization.strategyAdjustment.pillarAdjustments.map((adjustment) => (
                <div key={adjustment.pillarId} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{adjustment.pillarName}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">{adjustment.currentPercentage}%</span>
                      <ArrowRight className="h-3 w-3" />
                      <span className="font-medium text-blue-600">{adjustment.recommendedPercentage}%</span>
                    </div>
                  </div>
                  <Progress
                    value={adjustment.recommendedPercentage}
                    className="h-2"
                  />
                  <p className="text-xs text-muted-foreground">{adjustment.reason}</p>
                </div>
              ))}
            </div>

            {/* Frecuencia */}
            {optimization.strategyAdjustment.frequencyAdjustment && (
              <div className="border-t pt-3">
                <h4 className="text-sm font-medium mb-2">Frecuencia de Publicación</h4>
                <div className="flex items-center gap-3">
                  <Badge variant="outline">{optimization.strategyAdjustment.frequencyAdjustment.current} posts/semana</Badge>
                  <ArrowRight className="h-4 w-4" />
                  <Badge variant="default" className="bg-blue-600">
                    {optimization.strategyAdjustment.frequencyAdjustment.recommended} posts/semana
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {optimization.strategyAdjustment.frequencyAdjustment.reason}
                </p>
              </div>
            )}

            {optimization.shouldRegenerateStrategy && (
              <Button onClick={handleApply} disabled={isLoading || isApplying} className="w-full">
                {isApplying ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Aplicando Optimizaciones...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Aplicar Optimizaciones y Regenerar Estrategia
                  </>
                )}
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Long Term Changes */}
      {optimization.longTermChanges.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-orange-600" />
              <CardTitle>Cambios a Largo Plazo ({optimization.longTermChanges.length})</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {optimization.longTermChanges.slice(0, 3).map((rec) => (
              <div key={rec.id} className="p-3 rounded-lg border bg-muted/50">
                <div className="flex items-start gap-3">
                  {getCategoryIcon(rec.category)}
                  <div className="flex-1">
                    <h4 className="font-medium text-sm">{rec.title}</h4>
                    <p className="text-xs text-muted-foreground mt-1">{rec.recommendedChange}</p>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    {rec.priority}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
