"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bot, Sparkles, Zap, Loader2, CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";

interface AgentCommandCenterProps {
  hasActiveStrategy: boolean;
  strategyLoading: boolean;
  onGenerateStrategy: () => Promise<void> | void;
  hasConnectedAccounts: boolean;
  automationLoading: boolean;
  automationRunning: boolean;
  canRunAutopilot: boolean;
  onRunAutopilot: () => Promise<void> | void;
  automationPlan?: string;
  activeProfileName?: string | null;
}

export function AgentCommandCenter({
  hasActiveStrategy,
  strategyLoading,
  onGenerateStrategy,
  hasConnectedAccounts,
  automationLoading,
  automationRunning,
  canRunAutopilot,
  onRunAutopilot,
  automationPlan,
  activeProfileName,
}: AgentCommandCenterProps) {
  const strategyReady = hasActiveStrategy;
  const communityReady = hasConnectedAccounts;
  const autopilotReady = canRunAutopilot;

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 via-background to-cyan-500/5">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-xl">Centro de Operaciones IA</CardTitle>
            <CardDescription>
              Flujos críticos en una sola vista para ejecutar resultados más rápido.
            </CardDescription>
          </div>
          <Badge variant="outline" className="font-medium">
            Perfil activo: {activeProfileName || "Sin definir"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Bot className="h-4 w-4" />
              Agent Strategist
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Badge variant={strategyReady ? "secondary" : "destructive"}>
              {strategyReady ? "Activo" : "Pendiente"}
            </Badge>
            <p className="text-sm text-muted-foreground">
              Crea la estrategia base para contenido, horarios y pilares.
            </p>
            <Button className="w-full" onClick={onGenerateStrategy} disabled={strategyLoading}>
              {strategyLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Sparkles className="h-4 w-4 mr-2" />}
              {strategyReady ? "Regenerar Estrategia" : "Generar Estrategia"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              Community Manager IA
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Badge variant={communityReady ? "secondary" : "destructive"}>
              {communityReady ? "Listo" : "Sin datos"}
            </Badge>
            <p className="text-sm text-muted-foreground">
              Analiza métricas y convierte insights en acciones publicables.
            </p>
            <Button asChild variant="outline" className="w-full">
              <Link href="/recomendaciones">
                Abrir Community Manager IA
                <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Autopiloto Viral
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Badge variant={autopilotReady ? "secondary" : "destructive"}>
              {autopilotReady ? "Listo para ejecutar" : "Bloqueado"}
            </Badge>
            <p className="text-sm text-muted-foreground">
              Plan {automationPlan?.toUpperCase() || "N/D"}. Ejecuta generación y programación automática.
            </p>
            <Button className="w-full" onClick={onRunAutopilot} disabled={automationLoading || automationRunning || !autopilotReady}>
              {automationRunning ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Zap className="h-4 w-4 mr-2" />}
              Ejecutar Autopiloto
            </Button>
            {!autopilotReady && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                Requiere estrategia activa y redes conectadas.
              </p>
            )}
            {autopilotReady && (
              <p className="text-xs text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Todo listo para ejecutar sin fricción.
              </p>
            )}
          </CardContent>
        </Card>
      </CardContent>
    </Card>
  );
}
