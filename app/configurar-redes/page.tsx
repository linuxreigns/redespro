"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppLayout } from "@/components/app-layout";
import { AuthGuard } from "@/components/auth-guard";
import { NetworkSetupWizard } from "@/components/network-setup-wizard";
import { useNetworkSetup } from "@/hooks/use-network-setup";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Facebook, Instagram, CheckCircle2, AlertCircle, ArrowRight, Sparkles, Clock } from "lucide-react";
import { toast } from "sonner";

function ConfigurarRedesContent() {
  const searchParams = useSearchParams();
  const { status, fetchStatus, currentStep, resetWizard } = useNetworkSetup();
  const [showWizard, setShowWizard] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);

  useEffect(() => {
    fetchStatus();

    // Check for OAuth callback results
    const success = searchParams.get("success");
    const error = searchParams.get("error");
    const step = searchParams.get("step");

    if (success) {
      toast.success(`${success === "facebook" ? "Facebook" : "Instagram"} conectado exitosamente`);
      if (step) setWizardStep(parseInt(step));
      setShowWizard(true);
    }

    if (error) {
      toast.error(decodeURIComponent(error));
    }
  }, [searchParams, fetchStatus]);

  const handleStartSetup = () => {
    setWizardStep(1);
    setShowWizard(true);
  };

  const handleComplete = () => {
    setShowWizard(false);
    fetchStatus();
  };

  const hasFacebook = status?.hasFacebook;
  const hasInstagram = status?.hasInstagram;

  return (
    <AuthGuard>
      <AppLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-balance">Configurar Redes Sociales</h1>
            <p className="mt-2 text-muted-foreground leading-relaxed">
              Conecta tus redes sociales en menos de 3 minutos con nuestro asistente inteligente
            </p>
          </div>

          {/* Status Cards */}
          <div className="grid gap-4 md:grid-cols-2">
            {/* Facebook Card */}
            <Card className={hasFacebook ? "border-success/20 bg-success/5" : ""}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600">
                      <Facebook className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Facebook</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        {hasFacebook ? status.facebookPage : "No conectado"}
                      </p>
                    </div>
                  </div>
                  {hasFacebook ? (
                    <CheckCircle2 className="h-5 w-5 text-success" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {hasFacebook ? (
                  <div className="space-y-2">
                    <Badge variant="default" className="bg-success">
                      Conectado
                    </Badge>
                    <p className="text-xs text-muted-foreground">
                      Página conectada correctamente. Puedes publicar contenido automáticamente.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Badge variant="secondary">
                      Pendiente
                    </Badge>
                    <p className="text-xs text-muted-foreground">
                      Conecta tu página de Facebook para comenzar a publicar.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Instagram Card */}
            <Card className={hasInstagram ? "border-success/20 bg-success/5" : ""}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-pink-500">
                      <Instagram className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Instagram</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        {hasInstagram ? status.instagramAccount : "No conectado"}
                      </p>
                    </div>
                  </div>
                  {hasInstagram ? (
                    <CheckCircle2 className="h-5 w-5 text-success" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {hasInstagram ? (
                  <div className="space-y-2">
                    <Badge variant="default" className="bg-success">
                      Conectado
                    </Badge>
                    <p className="text-xs text-muted-foreground">
                      Cuenta de Instagram conectada. Publica en ambas redes simultáneamente.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Badge variant="secondary">
                      Opcional
                    </Badge>
                    <p className="text-xs text-muted-foreground">
                      Conecta Instagram para publicar en Facebook e Instagram a la vez.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Setup Wizard CTA */}
          {!hasFacebook && (
            <Card className="border-primary/20 bg-gradient-to-br from-primary/5 via-background to-primary/10">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Asistente de Configuración
                </CardTitle>
                <CardDescription>
                  Configura tus redes sociales en 4 pasos simples
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-4">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-background/50 border">
                    <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
                      1
                    </div>
                    <div>
                      <p className="text-sm font-medium">Conectar Facebook</p>
                      <p className="text-xs text-muted-foreground">Inicia sesión y acepta permisos</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-background/50 border">
                    <div className="h-8 w-8 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-sm font-bold">
                      2
                    </div>
                    <div>
                      <p className="text-sm font-medium">Seleccionar Página</p>
                      <p className="text-xs text-muted-foreground">Elige tu página de Facebook</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-background/50 border">
                    <div className="h-8 w-8 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-sm font-bold">
                      3
                    </div>
                    <div>
                      <p className="text-sm font-medium">Conectar Instagram</p>
                      <p className="text-xs text-muted-foreground">Opcional si tienes Instagram Business</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-background/50 border">
                    <div className="h-8 w-8 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-sm font-bold">
                      4
                    </div>
                    <div>
                      <p className="text-sm font-medium">Verificación</p>
                      <p className="text-xs text-muted-foreground">Confirmamos que todo esté listo</p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button 
                    className="flex-1" 
                    size="lg"
                    onClick={handleStartSetup}
                  >
                    Iniciar Configuración
                    <ArrowRight className="h-5 w-5 ml-2" />
                  </Button>
                  <Button variant="outline" size="lg" onClick={() => fetchStatus()}>
                    Actualizar Estado
                  </Button>
                </div>

                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  <span>Tiempo estimado: 2-3 minutos</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Benefits Section */}
          <Card>
            <CardHeader>
              <CardTitle>Beneficios de Conectar tus Redes</CardTitle>
              <CardDescription>
                Todo lo que puedes hacer una vez configuradas tus redes sociales
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="flex items-start gap-3 p-3 rounded-lg border bg-card">
                  <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-sm">Publicación Automática</p>
                    <p className="text-xs text-muted-foreground">Programa contenido y se publica automáticamente</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg border bg-card">
                  <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-sm">Contenido con IA</p>
                    <p className="text-xs text-muted-foreground">Genera posts optimizados para tu audiencia</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg border bg-card">
                  <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-sm">Métricas en Tiempo Real</p>
                    <p className="text-xs text-muted-foreground">Visualiza el rendimiento de tus publicaciones</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg border bg-card">
                  <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-sm">Calendario Visual</p>
                    <p className="text-xs text-muted-foreground">Planifica tu contenido semanal y mensual</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg border bg-card">
                  <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-sm">Multi-red</p>
                    <p className="text-xs text-muted-foreground">Publica en Facebook e Instagram a la vez</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg border bg-card">
                  <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-sm">Reportes Semanales</p>
                    <p className="text-xs text-muted-foreground">Recibe análisis automáticos de rendimiento</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Help Section */}
          <Card className="border-muted">
            <CardHeader>
              <CardTitle className="text-base">¿Necesitas Ayuda?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Si tienes problemas para conectar tus redes, asegúrate de:
              </p>
              <ul className="text-sm text-muted-foreground space-y-2 ml-4 list-disc">
                <li>Tener una página de Facebook (no perfil personal)</li>
                <li>Ser administrador de la página</li>
                <li>Tener Instagram Business vinculado a tu página (opcional)</li>
                <li>Usar la misma cuenta de Facebook donde administras la página</li>
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Setup Wizard Modal */}
        <NetworkSetupWizard
          open={showWizard}
          onOpenChange={setShowWizard}
          onComplete={handleComplete}
          initialStep={wizardStep}
        />
      </AppLayout>
    </AuthGuard>
  );
}

export default function ConfigurarRedesPage() {
  return (
    <Suspense fallback={
      <AuthGuard>
        <AppLayout>
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <p className="text-muted-foreground">Cargando...</p>
            </div>
          </div>
        </AppLayout>
      </AuthGuard>
    }>
      <ConfigurarRedesContent />
    </Suspense>
  );
}
