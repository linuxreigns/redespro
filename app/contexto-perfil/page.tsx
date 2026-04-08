"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { AppLayout } from "@/components/app-layout";
import { AuthGuard } from "@/components/auth-guard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { csrfFetch } from "@/hooks/use-csrf";

interface ActiveProfile {
  platform: "facebook" | "instagram";
  pageId: string;
  pageName: string;
}

interface ProfileContext {
  businessType?: string;
  businessDescription?: string;
  targetAudience?: string;
  goals?: string[];
  brandTone?: string;
  ctaPreference?: string;
  productsServices?: string;
  differentiators?: string;
  keywords?: string;
  extraInstructions?: string;
}

export default function ContextoPerfilPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeProfile, setActiveProfile] = useState<ActiveProfile | null>(null);
  const [context, setContext] = useState<ProfileContext>({});
  const [goalsInput, setGoalsInput] = useState("");

  const fetchContext = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/profile-context/active?_ts=${Date.now()}`, {
        credentials: "include",
        cache: "no-store",
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || data?.error || "No se pudo cargar contexto del perfil activo");
      }

      setActiveProfile(data.activeProfile);
      setContext(data.context || {});
      setGoalsInput(Array.isArray(data.context?.goals) ? data.context.goals.join(", ") : "");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Error cargando contexto";
      toast.error(message);
      setActiveProfile(null);
      setContext({});
      setGoalsInput("");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchContext();
  }, []);

  const updateField = (field: keyof ProfileContext, value: string) => {
    setContext((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!activeProfile) {
      toast.error("No hay perfil activo para guardar contexto");
      return;
    }

    try {
      setSaving(true);
      const payload: ProfileContext = {
        ...context,
        goals: goalsInput
          .split(",")
          .map((g) => g.trim())
          .filter(Boolean),
      };

      const res = await csrfFetch("/api/profile-context/active", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo guardar el contexto");
      }

      setContext(data.context || {});
      setGoalsInput(Array.isArray(data.context?.goals) ? data.context.goals.join(", ") : "");
      toast.success("Contexto del perfil guardado");
      await fetchContext();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Error guardando contexto";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthGuard>
      <AppLayout>
        <div className="max-w-4xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-bold">Contexto IA por Perfil</h1>
            <p className="text-muted-foreground">
              Define contexto específico del perfil activo para mejorar estrategias, análisis y contenido generado por IA.
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : !activeProfile ? (
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">
                  No hay perfil activo. Conecta una página en <strong>/conectar-redes</strong> para habilitar este contexto.
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Perfil Activo</CardTitle>
                  <CardDescription>
                    Este contexto se aplica al perfil seleccionado en redes.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-1 text-sm">
                  <p><strong>Página:</strong> {activeProfile.pageName}</p>
                  <p><strong>Plataforma:</strong> {activeProfile.platform}</p>
                  <p><strong>ID:</strong> {activeProfile.pageId}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Contexto del Negocio</CardTitle>
                  <CardDescription>
                    La IA usará esta información además de las métricas de redes.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Tipo de negocio</Label>
                      <Input
                        value={context.businessType || ""}
                        onChange={(e) => updateField("businessType", e.target.value)}
                        placeholder="Ej: educación, ecommerce, restaurante"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Tono de marca</Label>
                      <Input
                        value={context.brandTone || ""}
                        onChange={(e) => updateField("brandTone", e.target.value)}
                        placeholder="Ej: profesional cercano"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Descripción del negocio</Label>
                    <Textarea
                      value={context.businessDescription || ""}
                      onChange={(e) => updateField("businessDescription", e.target.value)}
                      placeholder="Qué haces, para quién, y qué resultado ofreces."
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Audiencia objetivo</Label>
                    <Textarea
                      value={context.targetAudience || ""}
                      onChange={(e) => updateField("targetAudience", e.target.value)}
                      placeholder="Quién es tu cliente ideal en este perfil."
                      rows={2}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Productos / servicios clave</Label>
                    <Textarea
                      value={context.productsServices || ""}
                      onChange={(e) => updateField("productsServices", e.target.value)}
                      placeholder="Lista breve de lo que quieres promover."
                      rows={2}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Diferenciadores</Label>
                    <Textarea
                      value={context.differentiators || ""}
                      onChange={(e) => updateField("differentiators", e.target.value)}
                      placeholder="Qué te hace diferente de la competencia."
                      rows={2}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Objetivos (separados por comas)</Label>
                    <Input
                      value={goalsInput}
                      onChange={(e) => setGoalsInput(e.target.value)}
                      placeholder="ej: generar leads, más mensajes, más ventas"
                    />
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>CTA preferido</Label>
                      <Input
                        value={context.ctaPreference || ""}
                        onChange={(e) => updateField("ctaPreference", e.target.value)}
                        placeholder="Ej: WhatsApp, DM, web"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Palabras clave</Label>
                      <Input
                        value={context.keywords || ""}
                        onChange={(e) => updateField("keywords", e.target.value)}
                        placeholder="Ej: tutorías, matemáticas, PTY"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Instrucciones adicionales para IA</Label>
                    <Textarea
                      value={context.extraInstructions || ""}
                      onChange={(e) => updateField("extraInstructions", e.target.value)}
                      placeholder="Indicaciones especiales de estilo, temas prohibidos, enfoque comercial, etc."
                      rows={3}
                    />
                  </div>

                  <div className="flex justify-end">
                    <Button onClick={handleSave} disabled={saving}>
                      {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                      Guardar contexto
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </AppLayout>
    </AuthGuard>
  );
}
