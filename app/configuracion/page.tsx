"use client"


import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { CreditCard, Bell, Shield, Link2, ExternalLink } from "lucide-react"
import { useEffect, useState } from "react"
import Link from "next/link"

// Force dynamic rendering (requires providers)
export const dynamic = 'force-dynamic';


interface SubscriptionData {
  plan: string | null
  status: string
  expiresAt: string | null
  orderId: string | null
}

export default function ConfiguracionPage() {
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchSubscription() {
      try {
        const res = await fetch("/api/subscription")
        if (res.ok) {
          const data = await res.json()
          setSubscription(data)
        }
      } catch (error) {
        console.error("Error fetching subscription:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchSubscription()
  }, [])

  const getPlanName = (plan: string | null) => {
    switch (plan) {
      case "starter_monthly":
        return "Starter Mensual"
      case "pro_monthly":
        return "Pro Mensual"
      case "starter_yearly":
        return "Starter Anual"
      case "pro_yearly":
        return "Pro Anual"
      default:
        return "Prueba Gratuita"
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-500">Activo</Badge>
      case "trial":
        return <Badge variant="secondary">Prueba</Badge>
      case "cancelled":
        return <Badge variant="destructive">Cancelado</Badge>
      case "on_hold":
        return <Badge variant="outline">En espera</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  return (
    <AuthGuard>
      <AppLayout>
        <div className="max-w-3xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-bold">Configuración</h1>
            <p className="text-muted-foreground">
              Administra tu cuenta y preferencias
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Plan y Facturación
              </CardTitle>
              <CardDescription>
                Tu plan actual y opciones de pago
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? (
                <p className="text-muted-foreground">Cargando...</p>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{getPlanName(subscription?.plan || null)}</p>
                      <p className="text-sm text-muted-foreground">
                        {subscription?.expiresAt 
                          ? `Válido hasta: ${new Date(subscription.expiresAt).toLocaleDateString()}`
                          : "Sin fecha de expiración"
                        }
                      </p>
                    </div>
                    {getStatusBadge(subscription?.status || "trial")}
                  </div>
                  <Separator />
                  <div className="flex gap-2">
                    <Link href="/facturacion">
                      <Button variant="outline">
                        <ExternalLink className="mr-2 h-4 w-4" />
                        Ver planes y facturación
                      </Button>
                    </Link>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Link2 className="h-5 w-5" />
                Redes Sociales Conectadas
              </CardTitle>
              <CardDescription>
                Administra tus conexiones a Instagram y Facebook
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/conectar-redes">
                <Button variant="outline">
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Administrar conexiones
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notificaciones
              </CardTitle>
              <CardDescription>
                Configura cómo quieres recibir alertas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Las notificaciones por email estarán disponibles próximamente.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Seguridad
              </CardTitle>
              <CardDescription>
                Tu cuenta está protegida con autenticación de Replit
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Tu sesión está activa y segura. La autenticación se maneja a través de tu cuenta de Replit.
              </p>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    </AuthGuard>
  )
}
