"use client"


import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Check, Sparkles, CreditCard, ShieldCheck, HelpCircle, ChevronDown, Loader2, ExternalLink, Clock, Gift } from "lucide-react"
import { useState } from "react"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { useSubscription, formatDate, getStatusLabel, getTrialStatusLabel } from "@/hooks/use-subscription"
import { Progress } from "@/components/ui/progress"

// Force dynamic rendering (requires providers)
export const dynamic = 'force-dynamic';


const WOOCOMMERCE_STORE_URL = process.env.NEXT_PUBLIC_WOOCOMMERCE_URL || "https://tu-tienda.com"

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

const PRODUCT_IDS = {
  starter_monthly: 3387,
  pro_monthly: 3389,
  starter_annual: 3390,
  pro_annual: 3391,
}

function getCheckoutUrl(productId: number): string {
  return `${WOOCOMMERCE_STORE_URL}/checkout/?add-to-cart=${productId}`
}

export default function FacturacionPage() {
  const [annualBilling, setAnnualBilling] = useState(false)
  const { subscription, hasSubscription, trial, isLoading } = useSubscription()

  const currentPlan = subscription?.plan || null
  const currentInterval = subscription?.interval || null
  const isActiveSub = subscription?.status === "active"
  const trialStatus = getTrialStatusLabel(trial)

  const starterProductId = annualBilling ? PRODUCT_IDS.starter_annual : PRODUCT_IDS.starter_monthly
  const proProductId = annualBilling ? PRODUCT_IDS.pro_annual : PRODUCT_IDS.pro_monthly

  const isCurrentPlan = (plan: string) => {
    if (!hasSubscription || !isActiveSub) return false
    const matchesPlan = currentPlan === plan
    const matchesInterval = currentInterval === (annualBilling ? "annual" : "monthly")
    return matchesPlan && matchesInterval
  }

  return (
    <AuthGuard>
      <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-balance">Plan y Facturación</h1>
          <p className="text-muted-foreground">Elige el plan que mejor se adapte a tu negocio</p>
        </div>

        {isLoading ? (
          <Card>
            <CardContent className="flex items-center justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">Cargando información de suscripción...</span>
            </CardContent>
          </Card>
        ) : hasSubscription && subscription ? (
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-muted-foreground">Plan actual:</p>
                    <Badge variant="default">
                      {subscription.plan === "pro" ? "Pro" : "Starter"} 
                      {subscription.interval === "annual" ? " Anual" : " Mensual"}
                    </Badge>
                    <Badge className={getStatusLabel(subscription.status).color}>
                      {getStatusLabel(subscription.status).label}
                    </Badge>
                  </div>
                  {subscription.currentPeriodEnd && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      Próxima facturación: {formatDate(subscription.currentPeriodEnd)}
                    </p>
                  )}
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-2xl font-bold">
                    ${subscription.priceAmount ? (subscription.priceAmount / 100).toFixed(0) : "0"}
                    <span className="text-base font-normal text-muted-foreground">
                      /{subscription.interval === "annual" ? "año" : "mes"}
                    </span>
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : trial?.isActive ? (
          <Card className="border-primary/50 bg-primary/5">
            <CardContent className="p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/20">
                    <Gift className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-lg">Prueba Gratuita Activa</p>
                      <Badge className={trialStatus.color}>
                        {trialStatus.label}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Tienes acceso completo a todas las funciones Pro durante tu prueba
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <div className="text-right">
                    <p className="text-3xl font-bold text-primary">{trial.daysRemaining}</p>
                    <p className="text-sm text-muted-foreground">días restantes</p>
                  </div>
                  <Progress value={Math.min(100, Math.max(0, (trial.daysRemaining / 30) * 100))} className="w-32 h-2" />
                </div>
              </div>
              <div className="mt-4 p-3 bg-primary/10 rounded-lg">
                <p className="text-sm text-primary-foreground">
                  <Clock className="inline h-4 w-4 mr-1" />
                  Tu prueba termina el {formatDate(trial.endsAt)}. Elige un plan para continuar sin interrupciones.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : trial?.isExpired ? (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-destructive/20">
                  <Clock className="h-5 w-5 text-destructive" />
                </div>
                <div>
                  <p className="font-medium">Tu prueba gratuita ha terminado</p>
                  <p className="text-sm text-muted-foreground">
                    Elige un plan para seguir gestionando tus redes sociales
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-warning/50 bg-warning/5">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning/20">
                  <CreditCard className="h-5 w-5 text-warning" />
                </div>
                <div>
                  <p className="font-medium">Sin suscripción activa</p>
                  <p className="text-sm text-muted-foreground">
                    Elige un plan para comenzar a gestionar tus redes sociales
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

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

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className={cn(isCurrentPlan("starter") && "border-primary/50")}>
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
              {isCurrentPlan("starter") ? (
                <Button variant="outline" className="w-full bg-transparent" disabled>
                  Plan actual
                </Button>
              ) : (
                <Button 
                  variant="outline" 
                  className="w-full gap-2" 
                  onClick={() => window.open(getCheckoutUrl(starterProductId), "_blank")}
                >
                  {hasSubscription ? "Cambiar a Starter" : "Elegir Starter"}
                  <ExternalLink className="h-4 w-4" />
                </Button>
              )}
            </CardContent>
          </Card>

          <Card className={cn("relative shadow-lg", isCurrentPlan("pro") ? "border-primary" : "border-primary/50")}>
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
              {isCurrentPlan("pro") ? (
                <Button variant="outline" className="w-full" disabled>
                  Plan actual
                </Button>
              ) : (
                <Button 
                  className="w-full gap-2"
                  onClick={() => window.open(getCheckoutUrl(proProductId), "_blank")}
                >
                  {hasSubscription ? "Cambiar a Pro" : "Elegir Pro"}
                  <ExternalLink className="h-4 w-4" />
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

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

        <Card>
          <CardHeader>
            <CardTitle>Preguntas frecuentes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <FAQItem
              question="¿Cómo funciona el pago?"
              answer="Al elegir un plan, serás redirigido a nuestra tienda segura para completar el pago. Una vez procesado, tu suscripción se activará automáticamente en tu cuenta de Redes Pro."
            />
            <FAQItem
              question="¿Publica automáticamente en mis redes?"
              answer="Sí, una vez que conectas tus cuentas de Instagram y Facebook, el sistema publicará automáticamente según el plan que hayas aprobado. Siempre puedes revisar y editar antes de que se publique."
            />
            <FAQItem
              question="¿Puedo cambiar de plan?"
              answer="Sí, puedes cambiar de plan en cualquier momento. El cambio se aplicará en tu próximo período de facturación."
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
