"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  Target,
  Sparkles,
  Loader2,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { usePerformanceAnalyst, type PerformanceReport } from "@/hooks/use-performance-analyst";

interface PerformanceInsightsProps {
  onAnalyzeComplete?: (report: PerformanceReport) => void;
}

export function PerformanceInsights({ onAnalyzeComplete }: PerformanceInsightsProps) {
  const { report, isAnalyzing, analyzePerformance, error, clearReport } = usePerformanceAnalyst();

  const handleAnalyze = async () => {
    const result = await analyzePerformance(30);
    if (result && onAnalyzeComplete) {
      onAnalyzeComplete(result);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-blue-600";
    if (score >= 40) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return "Excelente";
    if (score >= 60) return "Bueno";
    if (score >= 40) return "Regular";
    return "Necesita mejora";
  };

  const getInsightIcon = (type: string) => {
    switch (type) {
      case "success":
        return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case "warning":
        return <AlertTriangle className="h-5 w-5 text-red-600" />;
      case "opportunity":
        return <Lightbulb className="h-5 w-5 text-blue-600" />;
      default:
        return <TrendingUp className="h-5 w-5 text-yellow-600" />;
    }
  };

  const getInsightBg = (type: string) => {
    switch (type) {
      case "success":
        return "bg-green-50 border-green-200";
      case "warning":
        return "bg-red-50 border-red-200";
      case "opportunity":
        return "bg-blue-50 border-blue-200";
      default:
        return "bg-yellow-50 border-yellow-200";
    }
  };

  if (!report) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-purple-600" />
            <CardTitle>Análisis de Rendimiento</CardTitle>
          </div>
          <CardDescription>
            Obtén insights accionables basados en tus métricas
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <Lightbulb className="h-5 w-5 text-purple-500" />
            <p>
              Nuestro agente analizará tus métricas y generará recomendaciones personalizadas.
            </p>
          </div>
          <Button onClick={handleAnalyze} disabled={isAnalyzing} className="w-full">
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Analizando...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Analizar Rendimiento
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
              <CardTitle>Puntuación de Rendimiento</CardTitle>
            </div>
            <Button variant="ghost" size="sm" onClick={() => { clearReport(); handleAnalyze(); }}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Actualizar
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className={`text-4xl font-bold ${getScoreColor(report.score)}`}>
                {report.score}/100
              </div>
              <p className="text-sm text-muted-foreground">{getScoreLabel(report.score)}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium">Resumen</p>
              <p className="text-xs text-muted-foreground max-w-[200px]">{report.summary}</p>
            </div>
          </div>
          <Progress value={report.score} className="h-3" />
        </CardContent>
      </Card>

      {/* Patrones */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-blue-600" />
            <CardTitle>Patrones Detectados</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Mejor contenido</p>
              <Badge variant="secondary" className="text-sm">
                {report.patterns.bestContentType}
              </Badge>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Mejor día</p>
              <Badge variant="outline" className="text-sm capitalize">
                {report.patterns.bestDayOfWeek}
              </Badge>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Mejor hora</p>
              <Badge variant="outline" className="text-sm">
                {report.patterns.bestPostingTime}
              </Badge>
            </div>
          </div>
          <div className="flex gap-4 mt-3 pt-3 border-t">
            <div className="flex items-center gap-2">
              <ArrowUpRight className="h-4 w-4 text-green-600" />
              <span className="text-sm">Engagement: <strong>{report.patterns.avgEngagementRate.toFixed(2)}%</strong></span>
            </div>
            <div className="flex items-center gap-2">
              {report.patterns.growthRate >= 0 ? (
                <ArrowUpRight className="h-4 w-4 text-green-600" />
              ) : (
                <ArrowDownRight className="h-4 w-4 text-red-600" />
              )}
              <span className="text-sm">Crecimiento: <strong>{report.patterns.growthRate}%</strong></span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Insights */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-yellow-600" />
            <CardTitle>Insights ({report.insights.length})</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {report.insights.map((insight, index) => (
            <div
              key={index}
              className={`p-4 rounded-lg border ${getInsightBg(insight.type)}`}
            >
              <div className="flex items-start gap-3">
                {getInsightIcon(insight.type)}
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-sm">{insight.title}</h4>
                    <Badge
                      variant="outline"
                      className={`text-xs ${
                        insight.impact === "high"
                          ? "border-red-300 text-red-700 bg-red-50"
                          : insight.impact === "medium"
                          ? "border-yellow-300 text-yellow-700 bg-yellow-50"
                          : "border-green-300 text-green-700 bg-green-50"
                      }`}
                    >
                      Impacto {insight.impact}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{insight.description}</p>
                  <div className="flex items-center gap-2 text-sm">
                    <Target className="h-3 w-3 text-purple-600" />
                    <span className="text-purple-700 font-medium">{insight.recommendation}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Recomendaciones */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-600" />
            <CardTitle>Recomendaciones</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {report.recommendations.map((rec, index) => (
            <div key={index} className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
              <div className="flex-1">
                <p className="text-sm font-medium">{rec.action}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Impacto esperado: {rec.expectedImpact}
                </p>
              </div>
              <Badge
                variant={rec.priority === "high" ? "default" : "secondary"}
                className="text-xs"
              >
                {rec.priority === "high" ? "Alta" : rec.priority === "medium" ? "Media" : "Baja"}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
