"use client"

// Force dynamic rendering (requires providers)
export const dynamic = 'force-dynamic';

import { useState, useEffect } from "react";
import { Bell, Mail, Smartphone, Save } from "lucide-react";
import { useNotifications, type NotificationPreferences } from "@/hooks/use-notifications";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

export default function NotificationPreferencesPage() {
  const { preferences, updatePreferences, isLoading } = useNotifications();
  const [localPrefs, setLocalPrefs] = useState<NotificationPreferences | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (preferences) {
      setLocalPrefs(preferences);
    }
  }, [preferences]);

  const handleToggle = (key: keyof NotificationPreferences) => {
    setLocalPrefs((prev) => (prev ? { ...prev, [key]: !prev[key] } : null));
  };

  const handleSave = async () => {
    if (!localPrefs) return;

    setIsSaving(true);
    try {
      await updatePreferences(localPrefs);
      toast.success("Preferencias guardadas");
    } catch (_error) {
      toast.error("Error al guardar preferencias");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading || !localPrefs) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="h-64 flex items-center justify-center">
          <p className="text-muted-foreground">Cargando preferencias...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6 max-w-3xl">
      <div>
        <h1 className="text-3xl font-bold">Notificaciones</h1>
        <p className="text-muted-foreground">
          Configura cómo y cuándo quieres recibir notificaciones
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            <CardTitle>Canales de Notificación</CardTitle>
          </div>
          <CardDescription>
            Elige por qué medios quieres recibir notificaciones
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div>
                <Label htmlFor="emailEnabled" className="font-medium">
                  Notificaciones por Email
                </Label>
                <p className="text-sm text-muted-foreground">
                  Recibe resúmenes y alertas importantes en tu correo
                </p>
              </div>
            </div>
            <Switch
              id="emailEnabled"
              checked={localPrefs.emailEnabled}
              onCheckedChange={() => handleToggle("emailEnabled")}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Smartphone className="h-5 w-5 text-muted-foreground" />
              <div>
                <Label htmlFor="pushEnabled" className="font-medium">
                  Notificaciones Push
                </Label>
                <p className="text-sm text-muted-foreground">
                  Notificaciones en tiempo real en tu navegador
                </p>
              </div>
            </div>
            <Switch
              id="pushEnabled"
              checked={localPrefs.pushEnabled}
              onCheckedChange={() => handleToggle("pushEnabled")}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Marketing y Contenido</CardTitle>
          <CardDescription>
            Notificaciones sobre tu contenido y campañas
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="marketingPostsPublished" className="font-medium">
                Posts publicados
              </Label>
              <p className="text-sm text-muted-foreground">
                Cuando un post se publica exitosamente
              </p>
            </div>
            <Switch
              id="marketingPostsPublished"
              checked={localPrefs.marketingPostsPublished}
              onCheckedChange={() => handleToggle("marketingPostsPublished")}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="marketingCampaigns" className="font-medium">
                Campañas
              </Label>
              <p className="text-sm text-muted-foreground">
                Inicio y fin de campañas de marketing
              </p>
            </div>
            <Switch
              id="marketingCampaigns"
              checked={localPrefs.marketingCampaigns}
              onCheckedChange={() => handleToggle("marketingCampaigns")}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="marketingTips" className="font-medium">
                Tips de marketing
              </Label>
              <p className="text-sm text-muted-foreground">
                Consejos y sugerencias de la IA
              </p>
            </div>
            <Switch
              id="marketingTips"
              checked={localPrefs.marketingTips}
              onCheckedChange={() => handleToggle("marketingTips")}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Rendimiento y Métricas</CardTitle>
          <CardDescription>
            Reportes y alertas sobre el rendimiento de tus redes
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="performanceReports" className="font-medium">
                Reportes de rendimiento
              </Label>
              <p className="text-sm text-muted-foreground">
                Reportes semanales y mensuales
              </p>
            </div>
            <Switch
              id="performanceReports"
              checked={localPrefs.performanceReports}
              onCheckedChange={() => handleToggle("performanceReports")}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="performanceAlerts" className="font-medium">
                Alertas de rendimiento
              </Label>
              <p className="text-sm text-muted-foreground">
                Caídas significativas en engagement o seguidores
              </p>
            </div>
            <Switch
              id="performanceAlerts"
              checked={localPrefs.performanceAlerts}
              onCheckedChange={() => handleToggle("performanceAlerts")}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="performanceMilestones" className="font-medium">
                Hitos alcanzados
              </Label>
              <p className="text-sm text-muted-foreground">
                Cuando alcanzas objetivos importantes
              </p>
            </div>
            <Switch
              id="performanceMilestones"
              checked={localPrefs.performanceMilestones}
              onCheckedChange={() => handleToggle("performanceMilestones")}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sistema y Cuenta</CardTitle>
          <CardDescription>
            Notificaciones importantes de la plataforma
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="systemUpdates" className="font-medium">
                Actualizaciones del sistema
              </Label>
              <p className="text-sm text-muted-foreground">
                Nuevas funciones y mejoras
              </p>
            </div>
            <Switch
              id="systemUpdates"
              checked={localPrefs.systemUpdates}
              onCheckedChange={() => handleToggle("systemUpdates")}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="systemSecurity" className="font-medium">
                Seguridad
              </Label>
              <p className="text-sm text-muted-foreground">
                Alertas de seguridad importantes
              </p>
            </div>
            <Switch
              id="systemSecurity"
              checked={localPrefs.systemSecurity}
              onCheckedChange={() => handleToggle("systemSecurity")}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="systemBilling" className="font-medium">
                Facturación
              </Label>
              <p className="text-sm text-muted-foreground">
                Renovaciones y pagos de suscripción
              </p>
            </div>
            <Switch
              id="systemBilling"
              checked={localPrefs.systemBilling}
              onCheckedChange={() => handleToggle("systemBilling")}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recordatorios</CardTitle>
          <CardDescription>
            Te ayudamos a mantenerte consistente
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="reminderPostScheduled" className="font-medium">
                Posts programados
              </Label>
              <p className="text-sm text-muted-foreground">
                Recordatorios antes de publicar
              </p>
            </div>
            <Switch
              id="reminderPostScheduled"
              checked={localPrefs.reminderPostScheduled}
              onCheckedChange={() => handleToggle("reminderPostScheduled")}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="reminderStrategyReview" className="font-medium">
                Revisión de estrategia
              </Label>
              <p className="text-sm text-muted-foreground">
                Recordatorios para revisar tu estrategia
              </p>
            </div>
            <Switch
              id="reminderStrategyReview"
              checked={localPrefs.reminderStrategyReview}
              onCheckedChange={() => handleToggle("reminderStrategyReview")}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="reminderIncompleteSetup" className="font-medium">
                Configuración incompleta
              </Label>
              <p className="text-sm text-muted-foreground">
                Recordatorios para completar tu perfil
              </p>
            </div>
            <Switch
              id="reminderIncompleteSetup"
              checked={localPrefs.reminderIncompleteSetup}
              onCheckedChange={() => handleToggle("reminderIncompleteSetup")}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Resumen de Notificaciones</CardTitle>
          <CardDescription>
            Frecuencia del resumen de notificaciones
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Label htmlFor="digestFrequency" className="min-w-[150px]">
              Frecuencia del resumen
            </Label>
            <Select
              value={localPrefs.digestFrequency}
              onValueChange={(value) =>
                setLocalPrefs((prev) =>
                  prev ? { ...prev, digestFrequency: value } : null
                )
              }
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Selecciona frecuencia" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="daily">Diario</SelectItem>
                <SelectItem value="weekly">Semanal</SelectItem>
                <SelectItem value="monthly">Mensual</SelectItem>
                <SelectItem value="never">Nunca</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={isSaving} className="gap-2">
          <Save className="h-4 w-4" />
          {isSaving ? "Guardando..." : "Guardar Preferencias"}
        </Button>
      </div>
    </div>
  );
}
