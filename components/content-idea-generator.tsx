"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sparkles,
  Calendar,
  Clock,
  Hash,
  Image,
  Video,
  Layers,
  MessageSquare,
  Target,
  Loader2,
  CheckCircle2,
  ChevronRight,
  Lightbulb,
} from "lucide-react";
import { useContentPlanner, type ContentIdea } from "@/hooks/use-content-planner";
import { useStrategy } from "@/hooks/use-strategy";
import { toast } from "sonner";
import { csrfFetch } from "@/hooks/use-csrf";

interface ContentIdeaGeneratorProps {
  onIdeaSelected?: (idea: ContentIdea, date: string) => void;
  weekStart?: Date;
}

export function ContentIdeaGenerator({ onIdeaSelected, weekStart }: ContentIdeaGeneratorProps) {
  const { plan, isGenerating, generatePlan, isLoading, fillEmptyDays, error } = useContentPlanner();
  const { strategy } = useStrategy();
  const [selectedIdea, setSelectedIdea] = useState<ContentIdea | null>(null);
  const [activeTab, setActiveTab] = useState<"generate" | "results">("generate");

  const handleGenerate = async () => {
    try {
      const result = await generatePlan({
        count: 10,
        weekStart: weekStart?.toISOString(),
      });
      
      if (result) {
        toast.success(`${result.ideas.length} ideas generadas exitosamente`);
        setActiveTab("results");
      }
    } catch (err) {
      toast.error("Error al generar ideas");
    }
  };

  const handleGenerateForPillar = async (pillarId: string) => {
    try {
      const result = await generatePlan({
        count: 5,
        pillarId,
        weekStart: weekStart?.toISOString(),
      });
      
      if (result) {
        toast.success(`${result.ideas.length} ideas generadas para este pilar`);
        setActiveTab("results");
      }
    } catch (err) {
      toast.error("Error al generar ideas");
    }
  };

  const handleSelectIdea = (idea: ContentIdea) => {
    setSelectedIdea(idea);
  };

  const handleUseIdea = async () => {
    if (!selectedIdea || !onIdeaSelected) return;

    // Determinar fecha basada en el día sugerido
    const date = getNextOccurrence(selectedIdea.suggestedDay, selectedIdea.suggestedHour);
    
    onIdeaSelected(selectedIdea, date);
    toast.success("Idea lista para usar en el calendario");
  };

  const handleFillWeek = async () => {
    if (!strategy) return;

    // Generar ideas para toda la semana
    try {
      const result = await generatePlan({
        count: strategy.postingFrequency || 5,
        weekStart: weekStart?.toISOString(),
      });
      
      if (result) {
        toast.success(`Semana completada con ${result.ideas.length} ideas`);
        setActiveTab("results");
      }
    } catch (err) {
      toast.error("Error al completar semana");
    }
  };

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="generate">Generar Ideas</TabsTrigger>
          <TabsTrigger value="results" disabled={!plan}>
            Resultados {plan && `(${plan.ideas.length})`}
          </TabsTrigger>
        </TabsList>

        {/* Tab Generar */}
        <TabsContent value="generate" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-purple-600" />
                <CardTitle>Generador de Ideas con IA</CardTitle>
              </div>
              <CardDescription>
                Genera ideas de contenido alineadas con tu estrategia
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {strategy && (
                <div className="space-y-3">
                  <h4 className="text-sm font-medium">Pilares disponibles:</h4>
                  <div className="grid gap-2">
                    {strategy.pillars.map((pillar) => (
                      <div
                        key={pillar.id}
                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <Target className="h-4 w-4 text-purple-600" />
                          <div>
                            <p className="font-medium text-sm">{pillar.name}</p>
                            <p className="text-xs text-muted-foreground">{pillar.targetPercentage}% del contenido</p>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleGenerateForPillar(pillar.id)}
                          disabled={isGenerating}
                        >
                          Generar
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <Button
                  onClick={handleGenerate}
                  disabled={isGenerating || !strategy}
                  className="flex-1"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Generando...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Generar 10 Ideas
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={handleFillWeek}
                  disabled={isGenerating || !strategy}
                >
                  <Calendar className="h-4 w-4 mr-2" />
                  Semana Completa
                </Button>
              </div>

              {error && (
                <p className="text-sm text-destructive">{error}</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab Resultados */}
        <TabsContent value="results" className="space-y-4">
          {plan && (
            <div className="space-y-3">
              {plan.ideas.map((idea, index) => (
                <IdeaCard
                  key={idea.id}
                  idea={idea}
                  index={index + 1}
                  isSelected={selectedIdea?.id === idea.id}
                  onSelect={() => handleSelectIdea(idea)}
                />
              ))}

              {selectedIdea && (
                <Card className="border-green-200 bg-green-50/50">
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-green-600" />
                        <span className="font-medium text-green-800">
                          Idea seleccionada: {selectedIdea.title}
                        </span>
                      </div>
                      <Button
                        onClick={handleUseIdea}
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                      >
                        Usar esta Idea
                        <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

interface IdeaCardProps {
  idea: ContentIdea;
  index: number;
  isSelected: boolean;
  onSelect: () => void;
}

function IdeaCard({ idea, index, isSelected, onSelect }: IdeaCardProps) {
  const contentTypeIcons = {
    reel: Video,
    carousel: Layers,
    image: Image,
    story: MessageSquare,
  };

  const ContentTypeIcon = contentTypeIcons[idea.contentType] || Image;

  return (
    <Card
      className={`transition-all cursor-pointer ${
        isSelected
          ? "border-purple-400 bg-purple-50/50 ring-2 ring-purple-200"
          : "hover:border-purple-200"
      }`}
      onClick={onSelect}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              #{index}
            </Badge>
            <Badge variant="secondary" className="text-xs">
              <ContentTypeIcon className="h-3 w-3 mr-1" />
              {idea.contentType}
            </Badge>
            <Badge variant="outline" className="text-xs bg-purple-100 text-purple-700">
              <Target className="h-3 w-3 mr-1" />
              {idea.pillarName}
            </Badge>
          </div>
        </div>
        <CardTitle className="text-base mt-2">{idea.title}</CardTitle>
        <CardDescription className="text-sm">{idea.description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            <span className="capitalize">{idea.suggestedDay}</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            <span>{idea.suggestedHour}:00 hrs</span>
          </div>
        </div>

        <div className="bg-muted/50 rounded-lg p-3 space-y-2">
          <div className="flex items-center gap-1 text-xs font-medium">
            <Lightbulb className="h-3 w-3" />
            Idea visual:
          </div>
          <p className="text-sm text-muted-foreground">{idea.visualIdea}</p>
        </div>

        <div className="flex flex-wrap gap-1">
          {idea.hashtags.slice(0, 5).map((tag) => (
            <Badge key={tag} variant="outline" className="text-xs font-mono">
              <Hash className="h-3 w-3 mr-0.5" />
              {tag.replace("#", "")}
            </Badge>
          ))}
          {idea.hashtags.length > 5 && (
            <Badge variant="outline" className="text-xs">
              +{idea.hashtags.length - 5}
            </Badge>
          )}
        </div>

        <div className="pt-2 border-t">
          <p className="text-xs font-medium mb-1">Caption preview:</p>
          <p className="text-sm text-muted-foreground line-clamp-2">{idea.caption}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function getNextOccurrence(dayName: string, hour: number): string {
  const days = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const targetDay = days.indexOf(dayName.toLowerCase());
  
  const now = new Date();
  const currentDay = now.getDay();
  const daysUntilTarget = targetDay < currentDay ? 7 - (currentDay - targetDay) : targetDay - currentDay;
  
  const targetDate = new Date(now);
  targetDate.setDate(now.getDate() + daysUntilTarget);
  targetDate.setHours(hour, 0, 0, 0);
  
  return targetDate.toISOString();
}
