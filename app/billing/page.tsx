"use client";


import { useState } from "react";
import { AppLayout } from "@/components/app-layout";
import { PlanCards } from "@/components/plan-cards";
import { PlanComparisonTable } from "@/components/plan-comparison-table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePlanFeatures } from "@/hooks/use-plan-features";
import type { PlanName } from "@/lib/plan-config";

// Force dynamic rendering (requires providers)
export const dynamic = 'force-dynamic';


export default function BillingPage() {
  const { subscription, planName: currentPlan } = usePlanFeatures();
  const [selectedTab, setSelectedTab] = useState("plans");
  const [annual, setAnnual] = useState(false);

  const handleSelectPlan = (plan: PlanName) => {
    // Redirigir a WooCommerce para checkout
    // Esto debería construir la URL correcta de tu tienda WooCommerce
    const wooUrl = process.env.NEXT_PUBLIC_WC_STORE_URL || 'https://tu-tienda.com';
    const productIds: Record<PlanName, number> = {
      emprende: annual ? 102 : 101, // Emprende Anual | Emprende Mensual
      crece: annual ? 104 : 103,     // Crece Anual | Crece Mensual
      domina: annual ? 106 : 105,    // Domina Anual | Domina Mensual
    };

    const productId = productIds[plan];
    window.open(`${wooUrl}/producto/${productId}`, '_blank');
  };

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold">Planes y Precios</h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Elige el plan perfecto para tu negocio. Todos incluyen 14 días de prueba gratuita.
          </p>
        </div>

        {/* Current Plan Alert */}
        {subscription && subscription.subscription && (
          <div className="bg-muted p-4 rounded-lg text-center">
            <p className="text-sm">
              Plan actual: <span className="font-semibold">{subscription.subscription.plan.toUpperCase()}</span>
              {subscription.subscription.status === 'active' && (
                <span className="ml-2 text-green-600">✓ Activo</span>
              )}
              {subscription.subscription.nextPaymentDate && (
                <span className="ml-2 text-muted-foreground">
                  | Próximo pago: {new Date(subscription.subscription.nextPaymentDate).toLocaleDateString()}
                </span>
              )}
            </p>
          </div>
        )}

        {/* Tabs */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2">
            <TabsTrigger value="plans">Planes</TabsTrigger>
            <TabsTrigger value="comparison">Comparar</TabsTrigger>
          </TabsList>

          {/* Plans Tab */}
          <TabsContent value="plans" className="space-y-8">
            <PlanCards
              currentPlan={currentPlan}
              onSelectPlan={handleSelectPlan}
              annual={annual}
              onToggleAnnual={setAnnual}
            />
          </TabsContent>

          {/* Comparison Tab */}
          <TabsContent value="comparison">
            <PlanComparisonTable currentPlan={currentPlan} />
          </TabsContent>
        </Tabs>

        {/* FAQ Section */}
        <div className="max-w-3xl mx-auto space-y-6 pt-8">
          <h2 className="text-2xl font-bold text-center">Preguntas Frecuentes</h2>
          
          <div className="space-y-4">
            <details className="group bg-card border rounded-lg">
              <summary className="flex items-center justify-between p-4 cursor-pointer font-medium">
                ¿Puedo cambiar de plan en cualquier momento?
                <span className="transition group-open:rotate-180">▼</span>
              </summary>
              <div className="px-4 pb-4 text-muted-foreground">
                Sí, puedes upgrade o downgrade tu plan en cualquier momento. Los cambios se reflejarán en tu próxima facturación.
              </div>
            </details>

            <details className="group bg-card border rounded-lg">
              <summary className="flex items-center justify-between p-4 cursor-pointer font-medium">
                ¿Qué métodos de pago aceptan?
                <span className="transition group-open:rotate-180">▼</span>
              </summary>
              <div className="px-4 pb-4 text-muted-foreground">
                Aceptamos tarjetas de crédito/débito (Visa, MasterCard, American Express), PayPal, y transferencias bancarias para planes anuales.
              </div>
            </details>

            <details className="group bg-card border rounded-lg">
              <summary className="flex items-center justify-between p-4 cursor-pointer font-medium">
                ¿Puedo cancelar mi suscripción?
                <span className="transition group-open:rotate-180">▼</span>
              </summary>
              <div className="px-4 pb-4 text-muted-foreground">
                Sí, puedes cancelar en cualquier momento desde tu panel de facturación. Tu cuenta permanecerá activa hasta el final del período facturado.
              </div>
            </details>

            <details className="group bg-card border rounded-lg">
              <summary className="flex items-center justify-between p-4 cursor-pointer font-medium">
                ¿Qué pasa si excedo mis límites?
                <span className="transition group-open:rotate-180">▼</span>
              </summary>
              <div className="px-4 pb-4 text-muted-foreground">
                Te notificaremos cuando estés cerca de tus límites. Si los excedes, algunas funciones se bloquearán hasta el próximo ciclo o hasta que hagas upgrade.
              </div>
            </details>

            <details className="group bg-card border rounded-lg">
              <summary className="flex items-center justify-between p-4 cursor-pointer font-medium">
                ¿Ofrecen descuentos para organizaciones sin fines de lucro?
                <span className="transition group-open:rotate-180">▼</span>
              </summary>
              <div className="px-4 pb-4 text-muted-foreground">
                Sí, ofrecemos 20% de descuento para organizaciones sin fines de lucro y educativas. Contáctanos para más información.
              </div>
            </details>
          </div>
        </div>

        {/* Contact Sales */}
        <div className="bg-primary/5 border rounded-lg p-8 text-center max-w-2xl mx-auto">
          <h3 className="text-xl font-bold mb-2">¿Necesitas un plan personalizado?</h3>
          <p className="text-muted-foreground mb-4">
            Para empresas con necesidades especiales, ofrecemos planes enterprise con características personalizadas.
          </p>
          <a
            href="mailto:ventas@redespro.com"
            className="inline-flex items-center text-primary font-medium hover:underline"
          >
            Contactar ventas →
          </a>
        </div>
      </div>
    </AppLayout>
  );
}
