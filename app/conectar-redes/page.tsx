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
} from "lucide-react"
import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"

export default function ConectarRedesPage() {
  const [instagramConnected, setInstagramConnected] = useState(true)
  const [facebookConnected, setFacebookConnected] = useState(true)
  const [showConnectionModal, setShowConnectionModal] = useState(false)
  const [connectionStep, setConnectionStep] = useState(1)
  const [selectedNetwork, setSelectedNetwork] = useState<"instagram" | "facebook">("instagram")

  const handleConnect = (network: "instagram" | "facebook") => {
    setSelectedNetwork(network)
    setConnectionStep(1)
    setShowConnectionModal(true)
  }

  const handleNextStep = () => {
    if (connectionStep < 3) {
      setConnectionStep(connectionStep + 1)
    } else {
      // Simulation: complete connection
      if (selectedNetwork === "instagram") {
        setInstagramConnected(true)
      } else {
        setFacebookConnected(true)
      }
      setShowConnectionModal(false)
    }
  }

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

        {/* Connection Status Cards */}
        <div className="grid gap-4 md:grid-cols-2">
          {/* Instagram */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-pink-500">
                    <Instagram className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Instagram</CardTitle>
                    <p className="text-sm text-muted-foreground">@cafepanamcentro</p>
                  </div>
                </div>
                {instagramConnected ? (
                  <CheckCircle2 className="h-5 w-5 text-success" />
                ) : (
                  <XCircle className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Estado</span>
                  <Badge variant={instagramConnected ? "default" : "secondary"}>
                    {instagramConnected ? "Conectado" : "No conectado"}
                  </Badge>
                </div>
                {instagramConnected && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Última sincronización</span>
                    <span className="font-medium">Hace 5 minutos</span>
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
                    Reconectar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 bg-transparent"
                    onClick={() => setInstagramConnected(false)}
                  >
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

          {/* Facebook */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-600">
                    <Facebook className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Facebook</CardTitle>
                    <p className="text-sm text-muted-foreground">Café Panamá Centro</p>
                  </div>
                </div>
                {facebookConnected ? (
                  <CheckCircle2 className="h-5 w-5 text-success" />
                ) : (
                  <XCircle className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Estado</span>
                  <Badge variant={facebookConnected ? "default" : "secondary"}>
                    {facebookConnected ? "Conectado" : "No conectado"}
                  </Badge>
                </div>
                {facebookConnected && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Última sincronización</span>
                    <span className="font-medium">Hace 5 minutos</span>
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
                    Reconectar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 bg-transparent"
                    onClick={() => setFacebookConnected(false)}
                  >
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

        {/* Checklist */}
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

        {/* Plan B Section */}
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

        {/* Common Errors */}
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
      </div>

      {/* Connection Modal */}
      <Dialog open={showConnectionModal} onOpenChange={setShowConnectionModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Conectar {selectedNetwork === "instagram" ? "Instagram" : "Facebook"}</DialogTitle>
            <DialogDescription>Paso {connectionStep} de 3</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {connectionStep === 1 && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 rounded-lg border p-4">
                  {selectedNetwork === "instagram" ? (
                    <Instagram className="h-8 w-8 text-pink-500" />
                  ) : (
                    <Facebook className="h-8 w-8 text-blue-600" />
                  )}
                  <div>
                    <p className="font-medium">Iniciar conexión con Meta</p>
                    <p className="text-sm text-muted-foreground">Te redirigiremos a Meta para autorizar la conexión</p>
                  </div>
                </div>
              </div>
            )}

            {connectionStep === 2 && (
              <div className="space-y-4">
                <Label>Seleccionar Página de Facebook</Label>
                <Select defaultValue="cafe-panama">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cafe-panama">Café Panamá Centro</SelectItem>
                    <SelectItem value="other">Otra página...</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {connectionStep === 3 && (
              <div className="space-y-4">
                <div className="rounded-lg bg-success/10 p-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-8 w-8 text-success" />
                    <div>
                      <p className="font-medium">Cuenta confirmada</p>
                      <p className="text-sm text-muted-foreground">
                        {selectedNetwork === "instagram" ? "@cafepanamcentro" : "Café Panamá Centro"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConnectionModal(false)}>
              Cancelar
            </Button>
            <Button onClick={handleNextStep}>{connectionStep === 3 ? "Completar" : "Siguiente"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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
