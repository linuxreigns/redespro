"use client"

import { Label } from "@/components/ui/label"
import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Instagram,
  Facebook,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Download,
  Copy,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Loader2,
  RefreshCw,
} from "lucide-react"
import { useState, useEffect, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { toast } from "sonner"
import { csrfFetch } from "@/hooks/use-csrf"

interface SocialConnection {
  connected: boolean
  username?: string
  pageName?: string
  connectedAt?: string
  isExpired?: boolean
}

interface ConnectionsState {
  instagram: SocialConnection | null
  facebook: SocialConnection | null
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
  )
}

function ConectarRedesContent() {
  const [connections, setConnections] = useState<ConnectionsState>({
    instagram: null,
    facebook: null,
  })
  const [loading, setLoading] = useState(true)
  const [disconnecting, setDisconnecting] = useState<string | null>(null)
  const searchParams = useSearchParams()

  useEffect(() => {
    fetchConnections()

    const success = searchParams.get("success")
    const error = searchParams.get("error")

    if (success) {
      toast.success(`${success === "instagram" ? "Instagram" : "Facebook"} conectado exitosamente`)
      window.history.replaceState({}, "", "/conectar-redes")
    }

    if (error) {
      toast.error(decodeURIComponent(error))
      window.history.replaceState({}, "", "/conectar-redes")
    }
  }, [searchParams])

  async function fetchConnections() {
    try {
      const res = await fetch("/api/social/connections")
      if (res.ok) {
        const data = await res.json()
        setConnections(data)
      }
    } catch (error) {
      console.error("Error fetching connections:", error)
    } finally {
      setLoading(false)
    }
  }

  function handleConnect(platform: "instagram" | "facebook") {
    window.location.href = `/api/auth/${platform}/connect`
  }

  async function handleDisconnect(platform: "instagram" | "facebook") {
    setDisconnecting(platform)
    try {
      const res = await csrfFetch(`/api/social/${platform}/disconnect`, {
        method: "DELETE",
      })
      if (res.ok) {
        setConnections(prev => ({
          ...prev,
          [platform]: null,
        }))
        toast.success(`${platform === "instagram" ? "Instagram" : "Facebook"} desconectado`)
      } else {
        toast.error("Error al desconectar")
      }
    } catch (error) {
      toast.error("Error al desconectar")
    } finally {
      setDisconnecting(null)
    }
  }

  const instagramConnected = connections.instagram?.connected
  const facebookConnected = connections.facebook?.connected

  return (
    <AuthGuard>
      <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-balance">Conectar Instagram y Facebook</h1>
          <p className="mt-2 text-muted-foreground leading-relaxed">
            Conecta tus redes sociales para comenzar a publicar automáticamente
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-pink-500">
                        <Instagram className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">Instagram</CardTitle>
                        <p className="text-sm text-muted-foreground">
                          {instagramConnected ? `@${connections.instagram?.username}` : "No conectado"}
                        </p>
                      </div>
                    </div>
                    {instagramConnected ? (
                      connections.instagram?.isExpired ? (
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
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Estado</span>
                      <Badge variant={instagramConnected ? (connections.instagram?.isExpired ? "secondary" : "default") : "secondary"}>
                        {instagramConnected ? (connections.instagram?.isExpired ? "Expirado" : "Conectado") : "No conectado"}
                      </Badge>
                    </div>
                    {instagramConnected && connections.instagram?.pageName && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Página</span>
                        <span className="font-medium">{connections.instagram.pageName}</span>
                      </div>
                    )}
                  </div>
                  {instagramConnected ? (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 bg-transparent"
                        onClick={() => handleConnect("instagram")}
                      >
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Reconectar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 bg-transparent"
                        onClick={() => handleDisconnect("instagram")}
                        disabled={disconnecting === "instagram"}
                      >
                        {disconnecting === "instagram" ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : null}
                        Desconectar
                      </Button>
                    </div>
                  ) : (
                    <Button className="w-full" onClick={() => handleConnect("instagram")}>
                      Conectar Instagram
                    </Button>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-600">
                        <Facebook className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">Facebook</CardTitle>
                        <p className="text-sm text-muted-foreground">
                          {facebookConnected ? connections.facebook?.pageName : "No conectado"}
                        </p>
                      </div>
                    </div>
                    {facebookConnected ? (
                      connections.facebook?.isExpired ? (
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
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Estado</span>
                      <Badge variant={facebookConnected ? (connections.facebook?.isExpired ? "secondary" : "default") : "secondary"}>
                        {facebookConnected ? (connections.facebook?.isExpired ? "Expirado" : "Conectado") : "No conectado"}
                      </Badge>
                    </div>
                    {facebookConnected && connections.facebook?.username && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Usuario</span>
                        <span className="font-medium">{connections.facebook.username}</span>
                      </div>
                    )}
                  </div>
                  {facebookConnected ? (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 bg-transparent"
                        onClick={() => handleConnect("facebook")}
                      >
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Reconectar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 bg-transparent"
                        onClick={() => handleDisconnect("facebook")}
                        disabled={disconnecting === "facebook"}
                      >
                        {disconnecting === "facebook" ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : null}
                        Desconectar
                      </Button>
                    </div>
                  ) : (
                    <Button className="w-full" onClick={() => handleConnect("facebook")}>
                      Conectar Facebook
                    </Button>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Checklist para conectar</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <ChecklistItem
                    title="Tu Instagram debe ser cuenta profesional (Empresa o Creador)"
                    help="En Instagram: Ve a Configuración → Cuenta → Cambiar tipo de cuenta → Elegir Cuenta Profesional"
                  />
                  <ChecklistItem
                    title="Tu Instagram debe estar vinculado a una página de Facebook"
                    help="En Instagram: Ve a Configuración → Cuenta → Vinculación de cuentas → Página de Facebook"
                  />
                  <ChecklistItem
                    title="Debes tener acceso de administrador a la página"
                    help="En Facebook: Ve a tu Página → Configuración → Roles de página → Verifica que tienes rol de Administrador"
                  />
                  <ChecklistItem
                    title="WhatsApp activo para recibir consultas"
                    help="Configura tu número de WhatsApp en Instagram: Configuración → Información empresarial → Agregar información de contacto"
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="border-primary/20 bg-primary/5">
              <CardHeader>
                <CardTitle>Si aún no puedes conectar</CardTitle>
                <p className="text-sm text-muted-foreground">
                  No te preocupes, puedes seguir usando el contenido generado publicándolo manualmente
                </p>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  <Button variant="outline" className="gap-2 bg-transparent">
                    <Download className="h-4 w-4" />
                    Descargar contenido
                  </Button>
                  <Button variant="outline" className="gap-2 bg-transparent">
                    <Copy className="h-4 w-4" />
                    Copiar textos
                  </Button>
                  <Button variant="outline" className="gap-2 bg-transparent">
                    <BookOpen className="h-4 w-4" />
                    Ver guía rápida
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Problemas comunes y soluciones</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <ErrorSolution
                  error="No encuentro mi Instagram"
                  solution="Asegúrate de que tu Instagram esté vinculado a una página de Facebook. Solo las cuentas profesionales pueden conectarse."
                />
                <ErrorSolution
                  error="No tengo permisos de administrador"
                  solution="Pídele al dueño de la página de Facebook que te agregue como administrador desde Configuración de Página → Roles."
                />
                <ErrorSolution
                  error="Tu Instagram no es profesional"
                  solution="Cambia tu cuenta a profesional en Instagram: Configuración → Cuenta → Cambiar a cuenta profesional."
                />
              </CardContent>
            </Card>
          </>
        )}
      </div>
      </AppLayout>
    </AuthGuard>
  )
}

function ChecklistItem({ title, help }: { title: string; help: string }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className="rounded-lg border p-3">
        <CollapsibleTrigger asChild>
          <Button variant="ghost" className="h-auto w-full justify-between p-0 hover:bg-transparent">
            <div className="flex items-start gap-3 text-left">
              <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-success" />
              <span className="flex-1 text-sm leading-relaxed">{title}</span>
            </div>
            {isOpen ? (
              <ChevronDown className="h-4 w-4 flex-shrink-0" />
            ) : (
              <ChevronRight className="h-4 w-4 flex-shrink-0" />
            )}
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-2">
          <div className="ml-8 rounded-md bg-muted/50 p-3">
            <p className="text-xs text-muted-foreground leading-relaxed">{help}</p>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  )
}

function ErrorSolution({ error, solution }: { error: string; solution: string }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className="rounded-lg border border-warning/20 bg-warning/5 p-3">
        <CollapsibleTrigger asChild>
          <Button variant="ghost" className="h-auto w-full justify-between p-0 hover:bg-transparent">
            <div className="flex items-start gap-3 text-left">
              <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-warning" />
              <span className="flex-1 text-sm font-medium leading-relaxed">{error}</span>
            </div>
            {isOpen ? (
              <ChevronDown className="h-4 w-4 flex-shrink-0" />
            ) : (
              <ChevronRight className="h-4 w-4 flex-shrink-0" />
            )}
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-2">
          <div className="ml-8 rounded-md bg-background p-3">
            <p className="text-xs text-muted-foreground leading-relaxed">{solution}</p>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  )
}
