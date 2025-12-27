"use client"

import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Check, Sparkles, CreditCard, ShieldCheck, HelpCircle, ChevronDown } from "lucide-react"
import { useState } from "react"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"

const starterFeatures = [
  "Publicación automática",
  "Contenido generado por IA",
  "Reportes básicos",
  "Instagram + Facebook",
  "Hasta 12 posts/mes",
]

const proFeatures = [
  "Todo de Starter, más:",
  "Optimización continua",
  "Recomendaciones automáticas",
  "Reportes avanzados",
  "Posts ilimitados",
  "Análisis de competencia",
  "Soporte prioritario",
]

export default function FacturacionPage() {
  const [annualBilling, setAnnualBilling] = useState(false)

  return (
    <AuthGuard>
      <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-balance">Plan y Facturación</h1>
          <p className="text-muted-foreground">Elige el plan que mejor se adapte a tu negocio</p>
        </div>

        {/* Current Plan */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm text-muted-foreground">Plan actual:</p>
                  <Badge variant="default">Starter</Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">Próxima facturación: 28 de diciembre, 2024</p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-2xl font-bold">${annualBilling ? "41" : "49"}/mes</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Annual/monthly toggle above pricing cards */}
        <div className="flex items-center justify-center gap-3">
          <Label htmlFor="annual-billing" className={!annualBilling ? "font-semibold" : ""}>
            Mensual
          </Label>
          <Switch id="annual-billing" checked={annualBilling} onCheckedChange={setAnnualBilling} />
          <Label htmlFor="annual-billing" className={annualBilling ? "font-semibold" : ""}>
            Anual
          </Label>
          {annualBilling && (
            <Badge variant="default" className="ml-2">
              Ahorra 2 meses
            </Badge>
          )}
        </div>

        {/* Pricing Cards */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Starter Plan */}
          <Card>
            <CardHeader>
              <div className="space-y-2">
                <CardTitle>Plan Starter</CardTitle>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold">${annualBilling ? "41" : "49"}</span>
                  <span className="text-muted-foreground">/ mes</span>
                </div>
                {annualBilling && <p className="text-sm text-muted-foreground">$490/año (normalmente $588)</p>}
                <p className="text-sm text-muted-foreground">Perfecto para comenzar tu presencia digital</p>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <ul className="space-y-3">
                {starterFeatures.map((feature, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-success" />
                    <span className="text-sm">{feature}</span>
                  </li>
                ))}
              </ul>
              <Button variant="outline" className="w-full bg-transparent" disabled>
                Plan actual
              </Button>
            </CardContent>
          </Card>

          {/* Pro Plan */}
          <Card className="relative border-primary/50 shadow-lg">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <Badge className="gap-1 px-3 py-1">
                <Sparkles className="h-3 w-3" />
                Recomendado
              </Badge>
            </div>
            <CardHeader>
              <div className="space-y-2">
                <CardTitle>Plan Pro</CardTitle>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold">${annualBilling ? "82" : "99"}</span>
                  <span className="text-muted-foreground">/ mes</span>
                </div>
                {annualBilling && <p className="text-sm text-muted-foreground">$990/año (normalmente $1,188)</p>}
                <p className="text-sm text-muted-foreground">Para negocios que quieren crecer rápido</p>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <ul className="space-y-3">
                {proFeatures.map((feature, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-primary" />
                    <span className={cn("text-sm", index === 0 && "font-medium")}>{feature}</span>
                  </li>
                ))}
              </ul>
              <Button className="w-full">Cambiar a Pro</Button>
            </CardContent>
          </Card>
        </div>

        {/* Guarantee */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <ShieldCheck className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">Garantía de resultados</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Si en 60 días no mejora al menos un indicador clave (mensajes, clics o alcance), te damos un mes
                  adicional sin costo. Sin preguntas, sin complicaciones.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Payment Method */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Método de pago</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded bg-muted">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium">•••• •••• •••• 4242</p>
                  <p className="text-sm text-muted-foreground">Vence 12/2025</p>
                </div>
              </div>
              <Button variant="outline" size="sm">
                Cambiar
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* FAQ section */}
        <Card>
          <CardHeader>
            <CardTitle>Preguntas frecuentes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <FAQItem
              question="¿Publica automáticamente en mis redes?"
              answer="Sí, una vez que conectas tus cuentas de Instagram y Facebook, el sistema publicará automáticamente según el plan que hayas aprobado. Siempre puedes revisar y editar antes de que se publique."
            />
            <FAQItem
              question="¿Puedo pausar las publicaciones?"
              answer="Por supuesto. Puedes pausar publicaciones individuales o todo el plan en cualquier momento desde el calendario. Tu suscripción seguirá activa y podrás reanudar cuando quieras."
            />
            <FAQItem
              question="¿En cuánto tiempo veo mejoras?"
              answer="La mayoría de nuestros clientes ven un aumento en mensajes y engagement en las primeras 2-3 semanas. Nuestro sistema optimiza continuamente basándose en los resultados de cada publicación."
            />
          </CardContent>
        </Card>
      </div>
      </AppLayout>
    </AuthGuard>
  )
}

function FAQItem({ question, answer }: { question: string; answer: string }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className="rounded-lg border p-3">
        <CollapsibleTrigger asChild>
          <Button variant="ghost" className="h-auto w-full justify-between p-0 hover:bg-transparent">
            <div className="flex items-start gap-3 text-left">
              <HelpCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" />
              <span className="flex-1 text-sm font-medium leading-relaxed">{question}</span>
            </div>
            <ChevronDown className={cn("h-4 w-4 flex-shrink-0 transition-transform", isOpen && "rotate-180")} />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-2">
          <div className="ml-8 rounded-md bg-muted/50 p-3">
            <p className="text-sm text-muted-foreground leading-relaxed">{answer}</p>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  )
}

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ")
}
