import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Target, Calendar, Clock, Hash, Sparkles, AlertCircle, CheckCircle2 } from "lucide-react";
import type { Strategy } from "@/hooks/use-strategy";
import { Button } from "@/components/ui/button";

interface StrategyWidgetProps {
  strategy: Strategy;
  onGenerateContent?: () => void;
}

export function StrategyWidget({ strategy, onGenerateContent }: StrategyWidgetProps) {
  const daysMap: Record<string, string> = {
    lunes: "Lun",
    martes: "Mar",
    miércoles: "Mié",
    jueves: "Jue",
    viernes: "Vie",
    sábado: "Sáb",
    domingo: "Dom",
  };

  const formatHour = (hour: number) => {
    const ampm = hour >= 12 ? "PM" : "AM";
    const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
    return `${displayHour} ${ampm}`;
  };

  return (
    <Card className="border-purple-200 bg-gradient-to-br from-purple-50/50 to-white">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-purple-600" />
            <CardTitle className="text-lg">Estrategia de Contenido</CardTitle>
          </div>
          <Badge variant={strategy.status === "active" ? "default" : "secondary"} className="bg-purple-600">
            {strategy.status === "active" ? "Activa" : strategy.status}
          </Badge>
        </div>
        <CardDescription>
          Versión {strategy.version} • {strategy.pillars.length} pilares • {strategy.postingFrequency} posts/semana
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Pilares */}
        <div>
          <h4 className="text-sm font-medium mb-2 flex items-center gap-1">
            <Target className="h-4 w-4" />
            Pilares de Contenido
          </h4>
          <div className="space-y-2">
            {strategy.pillars.map((pillar) => (
              <div key={pillar.id} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{pillar.name}</span>
                  <span className="text-muted-foreground">{pillar.targetPercentage}%</span>
                </div>
                <Progress value={pillar.targetPercentage} className="h-2" />
                <p className="text-xs text-muted-foreground">{pillar.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Mejores Horarios */}
        <div>
          <h4 className="text-sm font-medium mb-2 flex items-center gap-1">
            <Clock className="h-4 w-4" />
            Mejores Horarios
          </h4>
          <div className="flex flex-wrap gap-2">
            {strategy.bestPostingTimes.days.slice(0, 4).map((day) => (
              <Badge key={day} variant="outline" className="text-xs">
                {daysMap[day] || day}
              </Badge>
            ))}
            {strategy.bestPostingTimes.hours.slice(0, 3).map((hour) => (
              <Badge key={hour} variant="secondary" className="text-xs bg-purple-100 text-purple-700">
                {formatHour(hour)}
              </Badge>
            ))}
          </div>
        </div>

        {/* Hashtags */}
        <div>
          <h4 className="text-sm font-medium mb-2 flex items-center gap-1">
            <Hash className="h-4 w-4" />
            Estrategia de Hashtags
          </h4>
          <div className="flex flex-wrap gap-1">
            {strategy.hashtagStrategy.locationHashtags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="outline" className="text-xs font-mono">
                {tag}
              </Badge>
            ))}
            {strategy.hashtagStrategy.industryHashtags.slice(0, 2).map((tag) => (
              <Badge key={tag} variant="outline" className="text-xs font-mono">
                {tag}
              </Badge>
            ))}
          </div>
        </div>

        {/* Acción */}
        {onGenerateContent && (
          <Button onClick={onGenerateContent} className="w-full" size="sm">
            <Sparkles className="h-4 w-4 mr-2" />
            Generar Contenido con Estrategia
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

interface NoStrategyWidgetProps {
  onGenerate: () => void;
  isLoading?: boolean;
}

export function NoStrategyWidget({ onGenerate, isLoading }: NoStrategyWidgetProps) {
  return (
    <Card className="border-dashed border-2 border-purple-300 bg-purple-50/30">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-purple-600" />
          <CardTitle className="text-lg">Estrategia de Contenido</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-start gap-3 text-sm text-muted-foreground">
          <AlertCircle className="h-5 w-5 text-purple-500 flex-shrink-0 mt-0.5" />
          <p>
            No tienes una estrategia activa. Genera una estrategia personalizada con IA para optimizar tu contenido.
          </p>
        </div>
        <Button onClick={onGenerate} disabled={isLoading} className="w-full">
          {isLoading ? (
            <>
              <Sparkles className="h-4 w-4 mr-2 animate-spin" />
              Generando...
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
  );
}

interface NextActionWidgetProps {
  strategy: Strategy;
  onApply?: () => void;
}

export function NextActionWidget({ strategy, onApply }: NextActionWidgetProps) {
  // Determinar la próxima acción sugerida basada en la estrategia
  const getNextAction = () => {
    const now = new Date();
    const currentDay = now.toLocaleDateString("es-ES", { weekday: "long" }).toLowerCase();
    const currentHour = now.getHours();

    const bestDays = strategy.bestPostingTimes.days;
    const bestHours = strategy.bestPostingTimes.hours;

    // Encontrar el próximo mejor horario
    let nextDayIndex = -1;
    let nextHour = -1;

    for (let i = 0; i < bestDays.length; i++) {
      if (bestDays[i] === currentDay) {
        // Mismo día, buscar próxima hora
        for (const hour of bestHours) {
          if (hour > currentHour) {
            nextDayIndex = i;
            nextHour = hour;
            break;
          }
        }
        if (nextHour !== -1) break;
      }
    }

    // Si no hay más horas hoy, buscar el próximo día
    if (nextHour === -1) {
      const dayOrder = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
      const currentDayIndex = dayOrder.indexOf(currentDay);
      
      for (let i = 1; i <= 7; i++) {
        const nextDay = dayOrder[(currentDayIndex + i) % 7];
        if (bestDays.includes(nextDay)) {
          nextDayIndex = bestDays.indexOf(nextDay);
          nextHour = bestHours[0];
          break;
        }
      }
    }

    const pillar = strategy.pillars[0];
    
    return {
      day: bestDays[nextDayIndex] || bestDays[0],
      hour: nextHour || bestHours[0],
      pillar: pillar.name,
      contentType: pillar.contentTypes[0] || "post",
    };
  };

  const action = getNextAction();

  return (
    <Card className="border-green-200 bg-gradient-to-br from-green-50/50 to-white">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-green-600" />
          <CardTitle className="text-lg">Próxima Acción Sugerida</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-green-600" />
            <span className="font-medium capitalize">{action.day}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Clock className="h-4 w-4 text-green-600" />
            <span>{action.hour}:00 hrs (hora óptima)</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Target className="h-4 w-4 text-green-600" />
            <span>Pilar: <strong>{action.pillar}</strong></span>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Publicar un {action.contentType} alineado con tu estrategia aumentará el engagement en hasta 40%
        </p>
        {onApply && (
          <Button onClick={onApply} className="w-full" size="sm" variant="default">
            Crear Contenido Ahora
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
