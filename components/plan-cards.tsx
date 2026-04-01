"use client";

import { CheckCircle2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PLAN_CONFIGS, type PlanName } from "@/lib/plan-config";

interface PlanCardsProps {
  currentPlan?: PlanName;
  onSelectPlan?: (plan: PlanName) => void;
  showAnnualToggle?: boolean;
  annual?: boolean;
  onToggleAnnual?: (annual: boolean) => void;
}

export function PlanCards({
  currentPlan,
  onSelectPlan,
  showAnnualToggle = true,
  annual = false,
  onToggleAnnual,
}: PlanCardsProps) {
  const plans = Object.values(PLAN_CONFIGS) as Array<typeof PLAN_CONFIGS[PlanName]>;

  return (
    <div className="space-y-8">
      {/* Annual Toggle */}
      {showAnnualToggle && (
        <div className="flex items-center justify-center gap-4">
          <span className={`text-sm ${!annual ? 'font-medium' : 'text-muted-foreground'}`}>
            Mensual
          </span>
          <button
            onClick={() => onToggleAnnual?.(!annual)}
            className="relative h-6 w-11 rounded-full bg-primary transition-colors"
          >
            <span
              className={`absolute top-1 left-1 h-4 w-4 rounded-full bg-white transition-transform ${
                annual ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
          <span className={`text-sm ${annual ? 'font-medium' : 'text-muted-foreground'}`}>
            Anual
          </span>
          {annual && (
            <Badge variant="secondary" className="ml-2">
              Ahorra 2 meses
            </Badge>
          )}
        </div>
      )}

      {/* Plan Cards */}
      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const price = annual ? plan.pricing.annual : plan.pricing.monthly;
          const period = annual ? '/año' : '/mes';
          const isCurrentPlan = currentPlan === plan.id;
          const isRecommended = plan.recommended;

          return (
            <Card
              key={plan.id}
              className={`relative flex flex-col ${
                isRecommended ? 'border-primary shadow-lg scale-105' : ''
              } ${isCurrentPlan ? 'bg-muted' : ''}`}
            >
              {/* Badge */}
              {plan.badge && (
                <Badge
                  className="absolute -top-3 left-1/2 -translate-x-1/2"
                  variant={isRecommended ? 'default' : 'secondary'}
                >
                  {plan.badge}
                </Badge>
              )}

              <CardHeader className="text-center pb-4">
                <CardTitle className="text-2xl">{plan.displayName}</CardTitle>
                <CardDescription>{plan.tagline}</CardDescription>
              </CardHeader>

              <CardContent className="flex-1">
                {/* Price */}
                <div className="text-center mb-6">
                  <div className="flex items-baseline justify-center gap-1">
                    <span className="text-4xl font-bold">${price}</span>
                    <span className="text-muted-foreground">{period}</span>
                  </div>
                  {annual && (
                    <p className="text-sm text-muted-foreground mt-1">
                      Equivale a ${Math.round(price / 12)}/mes
                    </p>
                  )}
                </div>

                {/* Features */}
                <ul className="space-y-3 text-sm">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <span>{plan.limits.maxBrands === null ? 'Marcas ilimitadas' : `${plan.limits.maxBrands} marca${plan.limits.maxBrands > 1 ? 's' : ''}`}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <span>{plan.limits.maxUsers === null ? 'Usuarios ilimitados' : `${plan.limits.maxUsers} usuario${plan.limits.maxUsers > 1 ? 's' : ''}`}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <span>{plan.limits.maxPostsPerMonth === null ? 'Posts ilimitados' : `${plan.limits.maxPostsPerMonth} posts/mes`}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <span>{plan.limits.aiCaptionsPerMonth === null ? 'Captions IA ilimitados' : `${plan.limits.aiCaptionsPerMonth} captions IA/mes`}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <span>{plan.limits.aiImagesPerMonth === null ? 'Imágenes IA ilimitadas' : `${plan.limits.aiImagesPerMonth} imágenes IA/mes`}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <span>Calendario {plan.features.calendarView === 'weekly' ? 'semanal' : plan.features.calendarView === 'monthly' ? 'mensual' : 'trimestral'}</span>
                  </li>
                  {plan.features.advancedReports && (
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <span>Reportes avanzados</span>
                    </li>
                  )}
                  {plan.features.teamManagement && (
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <span>Gestión de equipo</span>
                    </li>
                  )}
                  {plan.features.apiAccess && (
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <span>API Access</span>
                    </li>
                  )}
                  {plan.features.prioritySupport && (
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <span>Soporte prioritario</span>
                    </li>
                  )}
                </ul>
              </CardContent>

              <CardFooter>
                <Button
                  className="w-full"
                  variant={isCurrentPlan ? 'outline' : isRecommended ? 'default' : 'outline'}
                  disabled={isCurrentPlan}
                  onClick={() => onSelectPlan?.(plan.id)}
                >
                  {isCurrentPlan ? 'Plan Actual' : annual ? 'Comenzar Prueba Anual' : 'Comenzar Prueba Gratuita'}
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {/* Trial Info */}
      <div className="text-center text-sm text-muted-foreground">
        <p>✓ 14 días de prueba gratuita ✓ Sin tarjeta de crédito ✓ Cancela cuando quieras</p>
      </div>
    </div>
  );
}
