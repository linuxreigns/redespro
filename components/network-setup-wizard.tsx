"use client";

import { useState, useEffect } from "react";
import { useNetworkSetup } from "@/hooks/use-network-setup";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Facebook,
  Instagram,
  CheckCircle2,
  Loader2,
  ArrowRight,
  Sparkles,
  Shield,
  Clock,
  X,
} from "lucide-react";

interface NetworkSetupWizardProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onComplete?: () => void;
  initialStep?: number;
}

export function NetworkSetupWizard({
  open = true,
  onOpenChange,
  onComplete,
  initialStep = 1,
}: NetworkSetupWizardProps) {
  const {
    loading,
    status,
    currentStep,
    fetchStatus,
    startSetup,
    connectInstagram,
    verifyConnections,
    skipSetup,
    completeSetup,
  } = useNetworkSetup();

  const [step, setStep] = useState(initialStep);
  const [selectedPageId, setSelectedPageId] = useState<string>("");

  useEffect(() => {
    setStep(initialStep);
    fetchStatus();
  }, [initialStep, fetchStatus]);

  const handleStartFacebook = async () => {
    const result = await startSetup("facebook");
    if (result?.success) {
      // OAuth popup opened, wait for callback
    }
  };

  const handleConnectInstagram = async () => {
    if (selectedPageId) {
      const success = await connectInstagram(selectedPageId);
      if (success) {
        setStep(3);
      }
    }
  };

  const handleVerify = async () => {
    const result = await verifyConnections();
    if (result?.isComplete) {
      setStep(4);
      completeSetup();
      onComplete?.();
    } else {
      setStep(4); // Still complete even without Instagram
    }
  };

  const handleSkip = () => {
    skipSetup();
    onOpenChange?.(false);
  };

  const handleComplete = () => {
    setStep(4);
    completeSetup();
    setTimeout(() => {
      onOpenChange?.(false);
      onComplete?.();
    }, 2000);
  };

  const getProgressValue = () => {
    switch (step) {
      case 1: return 25;
      case 2: return 50;
      case 3: return 75;
      case 4: return 100;
      default: return 0;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Sparkles className="h-5 w-5 text-primary" />
            Configuración de Redes Sociales
          </DialogTitle>
          <DialogDescription>
            Conecta tus redes en menos de 3 minutos
          </DialogDescription>
        </DialogHeader>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Paso {step} de 4</span>
            <span>{getProgressValue()}% completado</span>
          </div>
          <Progress value={getProgressValue()} className="h-2" />
        </div>

        {/* Step 1: Welcome */}
        {step === 1 && (
          <div className="space-y-6 py-4">
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Facebook className="h-5 w-5 text-blue-600" />
                  Conectar Facebook
                </CardTitle>
                <CardDescription>
                  Conecta tu página de Facebook para comenzar a publicar
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3 text-sm">
                  <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">Publicación automática</p>
                    <p className="text-muted-foreground">Programa y publica contenido automáticamente</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 text-sm">
                  <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">Métricas y análisis</p>
                    <p className="text-muted-foreground">Visualiza el rendimiento de tus publicaciones</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 text-sm">
                  <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">Contenido con IA</p>
                    <p className="text-muted-foreground">Genera contenido optimizado para tu audiencia</p>
                  </div>
                </div>

                <Button 
                  className="w-full mt-4" 
                  size="lg"
                  onClick={handleStartFacebook}
                  disabled={loading}
                >
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      Conectar con Facebook
                      <ArrowRight className="h-5 w-5 ml-2" />
                    </>
                  )}
                </Button>

                <p className="text-xs text-center text-muted-foreground">
                  <Shield className="h-3 w-3 inline mr-1" />
                  Solo necesitas hacer esto una vez. Tu cuenta está segura.
                </p>
              </CardContent>
            </Card>

            <div className="flex justify-between">
              <Button variant="ghost" onClick={handleSkip}>
                Saltar por ahora
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Instagram Connection */}
        {step === 2 && (
          <div className="space-y-6 py-4">
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Instagram className="h-5 w-5 text-pink-600" />
                  ¿Conectar Instagram también?
                </CardTitle>
                <CardDescription>
                  Tu página de Facebook tiene Instagram Business vinculado
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-background border">
                  <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                    <Instagram className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Instagram Business</p>
                    <p className="text-sm text-muted-foreground">Conecta para publicar en ambas redes</p>
                  </div>
                  <Badge variant="secondary">Recomendado</Badge>
                </div>

                <div className="flex items-start gap-3 text-sm">
                  <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">Publica en ambas redes a la vez</p>
                    <p className="text-muted-foreground">Ahorra tiempo publicando en Facebook e Instagram simultáneamente</p>
                  </div>
                </div>

                <Button 
                  className="w-full" 
                  size="lg"
                  onClick={handleConnectInstagram}
                  disabled={loading}
                >
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      Conectar Instagram
                      <ArrowRight className="h-5 w-5 ml-2" />
                    </>
                  )}
                </Button>

                <Button 
                  variant="ghost" 
                  className="w-full"
                  onClick={() => setStep(3)}
                >
                  Saltar Instagram por ahora
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Step 3: Verification */}
        {step === 3 && (
          <div className="space-y-6 py-4">
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-success" />
                  Verificando Conexiones
                </CardTitle>
                <CardDescription>
                  Estamos confirmando que todo esté configurado correctamente
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-background border">
                    <div className="flex items-center gap-3">
                      <Facebook className="h-5 w-5 text-blue-600" />
                      <span className="font-medium">Facebook</span>
                    </div>
                    {loading ? (
                      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    ) : (
                      <CheckCircle2 className="h-5 w-5 text-success" />
                    )}
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg bg-background border">
                    <div className="flex items-center gap-3">
                      <Instagram className="h-5 w-5 text-pink-600" />
                      <span className="font-medium">Instagram</span>
                    </div>
                    {loading ? (
                      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    ) : (
                      status?.hasInstagram ? (
                        <CheckCircle2 className="h-5 w-5 text-success" />
                      ) : (
                        <X className="h-5 w-5 text-muted-foreground" />
                      )
                    )}
                  </div>
                </div>

                <Button 
                  className="w-full mt-4" 
                  size="lg"
                  onClick={handleVerify}
                  disabled={loading}
                >
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    "Verificar Conexiones"
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Step 4: Complete */}
        {step === 4 && (
          <div className="space-y-6 py-4">
            <Card className="border-success/20 bg-success/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-success">
                  <CheckCircle2 className="h-6 w-6" />
                  ¡Configuración Completada!
                </CardTitle>
                <CardDescription>
                  Tus redes sociales están listas para usar
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3">
                  {status?.hasFacebook && (
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-background border">
                      <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                        <Facebook className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium">{status.facebookPage || "Facebook"}</p>
                        <p className="text-xs text-muted-foreground">Conectado correctamente</p>
                      </div>
                      <CheckCircle2 className="h-5 w-5 text-success ml-auto" />
                    </div>
                  )}

                  {status?.hasInstagram && (
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-background border">
                      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                        <Instagram className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="font-medium">{status.instagramAccount || "Instagram"}</p>
                        <p className="text-xs text-muted-foreground">Conectado correctamente</p>
                      </div>
                      <CheckCircle2 className="h-5 w-5 text-success ml-auto" />
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 p-3 rounded-lg bg-blue-50 text-blue-700 text-sm">
                  <Clock className="h-4 w-4 flex-shrink-0" />
                  <p>
                    El asistente de IA comenzará a generar contenido para tus redes en los próximos minutos
                  </p>
                </div>

                <Button 
                  className="w-full" 
                  size="lg"
                  onClick={handleComplete}
                >
                  Ir al Dashboard
                  <ArrowRight className="h-5 w-5 ml-2" />
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
