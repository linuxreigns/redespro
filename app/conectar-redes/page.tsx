"use client";

export const dynamic = 'force-dynamic';

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppLayout } from "@/components/app-layout";
import { AuthGuard } from "@/components/auth-guard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Instagram,
  Facebook,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
  LogOut,
  SearchCheck,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { csrfFetch } from "@/hooks/use-csrf";

interface SocialConnection {
  connected: boolean;
  username?: string;
  pageName?: string;
  isExpired?: boolean;
  expiresAt?: string;
  availablePages?: Array<{ id: string; name: string; instagramUsername?: string }>;
}

interface PageOption {
  id: string;
  name: string;
  selected: boolean;
  hasInstagram: boolean;
  instagramUsername?: string;
}

export default function ConectarRedesPage() {
  return (
    <Suspense fallback={
      <AuthGuard>
        <AppLayout>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </AppLayout>
      </AuthGuard>
    }>
      <ConectarRedesContent />
    </Suspense>
  );
}

function ConectarRedesContent() {
  const searchParams = useSearchParams();
  const [connections, setConnections] = useState<{
    instagram: SocialConnection | null;
    facebook: SocialConnection | null;
  }>({
    instagram: null,
    facebook: null,
  });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagnosticSummary, setDiagnosticSummary] = useState<string | null>(null);
  const [pageOptions, setPageOptions] = useState<{
    instagram: PageOption[];
    facebook: PageOption[];
  }>({
    instagram: [],
    facebook: [],
  });
  const [selectedPage, setSelectedPage] = useState<{
    instagram: string;
    facebook: string;
  }>({
    instagram: "",
    facebook: "",
  });

  const instagramPagesWithAccount = useMemo(
    () => pageOptions.instagram.filter((page) => page.hasInstagram),
    [pageOptions.instagram]
  );

  useEffect(() => {
    fetchConnections();
  }, []);

  useEffect(() => {
    // Mostrar mensajes de éxito/error
    const success = searchParams.get("success");
    const error = searchParams.get("error");

    if (success) {
      toast.success(
        `${success === "instagram" ? "Instagram" : "Facebook"} conectado correctamente`
      );
      // Limpiar URL sin recargar
      window.history.replaceState({}, "", "/conectar-redes");
      // Forzar recarga de conexiones
      setTimeout(() => fetchConnections(), 100);
    }

    if (error) {
      toast.error(decodeURIComponent(error));
      window.history.replaceState({}, "", "/conectar-redes");
    }
  }, [searchParams]);

  async function fetchConnections() {
    try {
      const res = await fetch(`/api/social-connect/status?_ts=${Date.now()}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      
      if (!res.ok) {
        return;
      }
      
      const data = await res.json();
      
      setConnections({
        instagram: data.instagram || null,
        facebook: data.facebook || null,
      });

      if (data.instagram?.connected) {
        void fetchAvailablePages("instagram");
      } else {
        setPageOptions((prev) => ({ ...prev, instagram: [] }));
        setSelectedPage((prev) => ({ ...prev, instagram: "" }));
      }

      if (data.facebook?.connected) {
        void fetchAvailablePages("facebook");
      } else {
        setPageOptions((prev) => ({ ...prev, facebook: [] }));
        setSelectedPage((prev) => ({ ...prev, facebook: "" }));
      }
    } catch (error) {
      console.error("[ConectarRedes] Error fetching connections:", error);
    } finally {
      setLoading(false);
    }
  }

  async function fetchAvailablePages(platform: "instagram" | "facebook") {
    try {
      setPageOptions((prev) => ({
        ...prev,
        [platform]: [],
      }));
      setSelectedPage((prev) => ({
        ...prev,
        [platform]: "",
      }));

      const res = await fetch(`/api/social-connect/pages?platform=${platform}&_ts=${Date.now()}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        console.error(`[ConectarRedes] Could not load pages for ${platform}:`, res.status, errorData);
        toast.error(
          errorData?.error ||
            `No se pudieron cargar páginas para ${platform === "instagram" ? "Instagram" : "Facebook"}`
        );
        setPageOptions((prev) => ({
          ...prev,
          [platform]: [],
        }));
        setSelectedPage((prev) => ({
          ...prev,
          [platform]: "",
        }));
        return;
      }

      const data = await res.json();
      const pages: PageOption[] = data.pages || [];
      setPageOptions((prev) => ({
        ...prev,
        [platform]: pages,
      }));

      const current = platform === "instagram"
        ? (pages.find((page) => page.selected && page.hasInstagram)?.id ||
          pages.find((page) => page.hasInstagram)?.id ||
          "")
        : (pages.find((page) => page.selected)?.id || pages[0]?.id || "");
      setSelectedPage((prev) => ({
        ...prev,
        [platform]: current,
      }));

      if (pages.length === 0) {
        toast.error(
          `No hay páginas disponibles para ${platform === "instagram" ? "Instagram" : "Facebook"} con el token actual`
        );
      }
    } catch (error) {
      console.error(`[ConectarRedes] Error loading pages for ${platform}:`, error);
      toast.error(`Error cargando páginas de ${platform === "instagram" ? "Instagram" : "Facebook"}`);
    }
  }

  async function handleSelectPage(platform: "instagram" | "facebook") {
    const pageId = selectedPage[platform];
    if (!pageId) {
      toast.error("Selecciona una página primero");
      return;
    }

    if (platform === "instagram") {
      const selected = pageOptions.instagram.find((page) => page.id === pageId);
      if (!selected?.hasInstagram) {
        toast.error("Esa página no tiene Instagram Business vinculado");
        return;
      }
    }

    try {
      setActionLoading(`select-${platform}`);
      const res = await csrfFetch(`/api/social-connect/${platform}/select-page`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ pageId }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo cambiar la página");
      }

      toast.success(`Página de ${platform === "instagram" ? "Instagram" : "Facebook"} actualizada`);
      await fetchConnections();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Error al cambiar página";
      toast.error(errorMessage);
    } finally {
      setActionLoading(null);
    }
  }

  async function handleMetaDiagnosis() {
    try {
      setDiagnosing(true);
      setDiagnosticSummary(null);

      const res = await fetch(`/api/social-connect/diagnose?_ts=${Date.now()}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo ejecutar el diagnóstico");
      }

      if (!data?.success) {
        const message = data?.lastDiagnostic?.message || data?.error || "No hay diagnóstico disponible";
        setDiagnosticSummary(message);
        toast.error(message);
        return;
      }

      const failed = (data.results || []).filter((r: any) => !r.ok);
      const summary = failed.length > 0
        ? failed.map((r: any) => `${r.platform}: ${r.message}`).join(" | ")
        : "Diagnóstico OK: permisos y acceso a páginas correctos.";

      setDiagnosticSummary(summary);
      if (failed.length > 0) {
        toast.error(summary);
      } else {
        toast.success(summary);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Error en diagnóstico";
      setDiagnosticSummary(errorMessage);
      toast.error(errorMessage);
    } finally {
      setDiagnosing(false);
    }
  }

  async function handleConnect(platform: "instagram" | "facebook") {
    try {
      setActionLoading(platform);
      const res = await fetch(`/api/social-connect/start?platform=${platform}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error("No se pudo iniciar la conexión");
      }

      const data = await res.json();

      if (!data?.success || !data?.authUrl) {
        throw new Error("Respuesta inválida al iniciar OAuth");
      }

      window.location.href = data.authUrl;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Error al conectar";
      toast.error(errorMessage);
    } finally {
      setActionLoading(null);
    }
  }

  async function handleDisconnect(platform: "instagram" | "facebook") {
    if (!confirm(`¿Estás seguro de desconectar ${platform === "instagram" ? "Instagram" : "Facebook"}?`)) {
      return;
    }

    try {
      setActionLoading(platform);
      const res = await csrfFetch(`/api/social-connect/${platform}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setConnections(prev => ({
          ...prev,
          [platform]: null,
        }));
        toast.success(`${platform === "instagram" ? "Instagram" : "Facebook"} desconectado`);
      } else {
        throw new Error("Error al desconectar");
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Error al desconectar";
      toast.error(errorMessage);
    } finally {
      setActionLoading(null);
    }
  }

  if (loading) {
    return (
      <AuthGuard>
        <AppLayout>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </AppLayout>
      </AuthGuard>
    );
  }

  const connectedCount = [connections.instagram?.connected, connections.facebook?.connected].filter(Boolean).length;
  const setupProgress = connectedCount === 2 ? "Completado" : connectedCount === 1 ? "Parcial" : "Pendiente";

  return (
    <AuthGuard>
      <AppLayout>
        <div className="space-y-6">
          <div className="rounded-xl border border-primary/20 bg-gradient-to-r from-primary/10 via-background to-cyan-500/10 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold">Conectar Redes Sociales</h1>
                <p className="mt-1 text-muted-foreground">
                  Flujo guiado: conecta, valida páginas y activa diagnóstico para evitar errores de publicación.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full border px-2.5 py-1">Estado: {setupProgress}</span>
                  <span className="rounded-full border px-2.5 py-1">Conectadas: {connectedCount}/2</span>
                  <span className="rounded-full border px-2.5 py-1">Sincroniza misma página en FB + IG</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchConnections}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refrescar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleMetaDiagnosis}
                  disabled={diagnosing}
                >
                  {diagnosing ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <SearchCheck className="h-4 w-4 mr-2" />
                  )}
                  Diagnóstico Meta
                </Button>
              </div>
            </div>
          </div>

          {diagnosticSummary && (
            <Card className="border-warning/20 bg-warning/5">
              <CardContent className="pt-6">
                <p className="text-sm">{diagnosticSummary}</p>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {/* Instagram Card */}
            <Card className={connections.instagram?.connected ? "border-success/20 bg-success/5" : ""}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-pink-500">
                      <Instagram className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Instagram</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        {connections.instagram?.connected
                          ? `@${connections.instagram.username}`
                          : "No conectado"}
                      </p>
                    </div>
                  </div>
                  {connections.instagram?.connected ? (
                    connections.instagram.isExpired ? (
                      <AlertCircle className="h-5 w-5 text-warning" />
                    ) : (
                      <CheckCircle2 className="h-5 w-5 text-success" />
                    )
                  ) : (
                    <XCircle className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {connections.instagram?.connected && (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Página</span>
                      <span className="font-medium">{connections.instagram.pageName}</span>
                    </div>
                    {connections.instagram.expiresAt && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Expira</span>
                        <span>{new Date(connections.instagram.expiresAt).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>
                )}

                {connections.instagram?.connected && (
                  <div className="space-y-2">
                    <label className="text-xs text-muted-foreground">Seleccionar página de Instagram</label>
                    <p className="text-xs text-muted-foreground">
                      Mostrando {pageOptions.instagram.length} páginas de Facebook, {instagramPagesWithAccount.length} con Instagram vinculado.
                    </p>
                    <div className="flex gap-2">
                      <select
                        className="h-9 flex-1 rounded-md border bg-background px-3 text-sm"
                        value={selectedPage.instagram}
                        onChange={(e) =>
                          setSelectedPage((prev) => ({ ...prev, instagram: e.target.value }))
                        }
                        disabled={actionLoading === "select-instagram"}
                      >
                        <option value="">Selecciona una página</option>
                        {pageOptions.instagram.map((page) => (
                          <option key={page.id} value={page.id} disabled={!page.hasInstagram}>
                            {page.name}
                            {page.hasInstagram
                              ? ` - IG @${page.instagramUsername || "sin-usuario"}`
                              : " - Sin Instagram Business"}
                          </option>
                        ))}
                      </select>
                      <Button
                        variant="outline"
                        onClick={() => handleSelectPage("instagram")}
                        disabled={
                          actionLoading === "select-instagram" ||
                          !selectedPage.instagram ||
                          pageOptions.instagram.length === 0
                        }
                      >
                        {actionLoading === "select-instagram" ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          "Aplicar"
                        )}
                      </Button>
                    </div>
                  </div>
                )}

                {connections.instagram?.connected ? (
                  <Button
                    variant="outline"
                    className="w-full bg-transparent"
                    onClick={() => handleDisconnect("instagram")}
                    disabled={actionLoading === "instagram"}
                  >
                    {actionLoading === "instagram" ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <LogOut className="mr-2 h-4 w-4" />
                    )}
                    Desconectar
                  </Button>
                ) : (
                  <Button
                    className="w-full"
                    onClick={() => handleConnect("instagram")}
                    disabled={actionLoading === "instagram"}
                  >
                    {actionLoading === "instagram" ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Instagram className="mr-2 h-4 w-4" />
                    )}
                    Conectar Instagram
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Facebook Card */}
            <Card className={connections.facebook?.connected ? "border-success/20 bg-success/5" : ""}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-600">
                      <Facebook className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Facebook</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        {connections.facebook?.connected
                          ? connections.facebook.pageName
                          : "No conectado"}
                      </p>
                    </div>
                  </div>
                  {connections.facebook?.connected ? (
                    connections.facebook.isExpired ? (
                      <AlertCircle className="h-5 w-5 text-warning" />
                    ) : (
                      <CheckCircle2 className="h-5 w-5 text-success" />
                    )
                  ) : (
                    <XCircle className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {connections.facebook?.connected && (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Página</span>
                      <span className="font-medium">{connections.facebook.pageName}</span>
                    </div>
                    {connections.facebook.expiresAt && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Expira</span>
                        <span>{new Date(connections.facebook.expiresAt).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>
                )}

                {connections.facebook?.connected && (
                  <div className="space-y-2">
                    <label className="text-xs text-muted-foreground">Seleccionar página de Facebook</label>
                    <p className="text-xs text-muted-foreground">
                      {pageOptions.facebook.length} páginas disponibles en Facebook.
                    </p>
                    <div className="flex gap-2">
                      <select
                        className="h-9 flex-1 rounded-md border bg-background px-3 text-sm"
                        value={selectedPage.facebook}
                        onChange={(e) =>
                          setSelectedPage((prev) => ({ ...prev, facebook: e.target.value }))
                        }
                        disabled={actionLoading === "select-facebook"}
                      >
                        <option value="">Selecciona una página</option>
                        {pageOptions.facebook.map((page) => (
                          <option key={page.id} value={page.id}>
                            {page.name}
                            {page.hasInstagram
                              ? ` - IG @${page.instagramUsername || "vinculado"}`
                              : " - Sin IG"}
                          </option>
                        ))}
                      </select>
                      <Button
                        variant="outline"
                        onClick={() => handleSelectPage("facebook")}
                        disabled={
                          actionLoading === "select-facebook" ||
                          !selectedPage.facebook ||
                          pageOptions.facebook.length === 0
                        }
                      >
                        {actionLoading === "select-facebook" ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          "Aplicar"
                        )}
                      </Button>
                    </div>
                  </div>
                )}

                {connections.facebook?.connected ? (
                  <Button
                    variant="outline"
                    className="w-full bg-transparent"
                    onClick={() => handleDisconnect("facebook")}
                    disabled={actionLoading === "facebook"}
                  >
                    {actionLoading === "facebook" ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <LogOut className="mr-2 h-4 w-4" />
                    )}
                    Desconectar
                  </Button>
                ) : (
                  <Button
                    className="w-full"
                    onClick={() => handleConnect("facebook")}
                    disabled={actionLoading === "facebook"}
                  >
                    {actionLoading === "facebook" ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Facebook className="mr-2 h-4 w-4" />
                    )}
                    Conectar Facebook
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Help Card */}
          <Card>
            <CardHeader>
              <CardTitle>¿Necesitas ayuda?</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="text-sm text-muted-foreground space-y-2">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-success mt-0.5 flex-shrink-0" />
                  <span>Tu Instagram debe ser cuenta <strong>profesional</strong> (Empresa o Creador)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-success mt-0.5 flex-shrink-0" />
                  <span>Tu Instagram debe estar <strong>vinculado a una página de Facebook</strong></span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-success mt-0.5 flex-shrink-0" />
                  <span>Debes tener acceso de <strong>administrador</strong> a la página de Facebook</span>
                </li>
              </ul>

              <div className="mt-5 rounded-lg border bg-muted/30 p-4">
                <p className="text-sm font-medium mb-3">Checklist guiado (Meta)</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <a
                    href="https://www.facebook.com/pages/create/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-between rounded-md border bg-background px-3 py-2 text-sm hover:bg-muted"
                  >
                    Crear Página de Facebook
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <a
                    href="https://business.facebook.com/settings/pages/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-between rounded-md border bg-background px-3 py-2 text-sm hover:bg-muted"
                  >
                    Business Settings: Páginas
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <a
                    href="https://www.facebook.com/settings?tab=profile_access"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-between rounded-md border bg-background px-3 py-2 text-sm hover:bg-muted"
                  >
                    Revisar acceso a Página
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <a
                    href="https://www.facebook.com/settings?tab=linked_accounts"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-between rounded-md border bg-background px-3 py-2 text-sm hover:bg-muted"
                  >
                    Vincular Instagram a Página
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  Después de ajustar permisos en Meta, vuelve aquí y ejecuta <strong>Diagnóstico Meta</strong>.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    </AuthGuard>
  );
}
