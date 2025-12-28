"use client";

import { useEffect, useState } from "react";
import { useSubscription } from "@/hooks/use-subscription";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, Sparkles, Zap } from "lucide-react";
import Link from "next/link";

const PLANS = [
  {
    name: "Starter",
    price: "$49",
    interval: "/mes",
    description: "Perfecto para empezar",
    features: [
      "1 cuenta de Instagram",
      "1 cuenta de Facebook",
      "Calendario de publicaciones",
      "Reportes semanales",
      "Soporte por email",
    ],
    productId: 3387,
    popular: false,
  },
  {
    name: "Pro",
    price: "$99",
    interval: "/mes",
    description: "Para negocios en crecimiento",
    features: [
      "3 cuentas de Instagram",
      "3 cuentas de Facebook",
      "Calendario de publicaciones",
      "Reportes semanales detallados",
      "Recomendaciones con IA",
      "Soporte prioritario",
      "Publicacion automatica",
    ],
    productId: 3389,
    popular: true,
  },
];

export function TrialExpiredModal() {
  const { trial, hasSubscription, subscription, isLoading } = useSubscription();
  const [open, setOpen] = useState(false);
  const [dismissedSession, setDismissedSession] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    
    const hasActiveSubscription = hasSubscription && subscription?.status === "active";
    if (hasActiveSubscription) return;

    if (trial?.isExpired && !dismissedSession) {
      setOpen(true);
    }
  }, [trial, hasSubscription, subscription, isLoading, dismissedSession]);

  const handleDismiss = () => {
    setDismissedSession(true);
    setOpen(false);
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setDismissedSession(true);
    }
    setOpen(isOpen);
  };

  const handleSubscribe = (productId: number) => {
    window.open(`https://linuxreigns.com/?add-to-cart=${productId}&quantity=1`, "_blank");
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader className="text-center">
          <DialogTitle className="text-2xl flex items-center justify-center gap-2">
            <Sparkles className="h-6 w-6 text-yellow-500" />
            Tu prueba gratuita ha terminado
          </DialogTitle>
          <DialogDescription className="text-base">
            Elige un plan para continuar usando Redes Pro y hacer crecer tu negocio
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid md:grid-cols-2 gap-4 mt-4">
          {PLANS.map((plan) => (
            <Card 
              key={plan.productId} 
              className={`relative ${plan.popular ? "border-2 border-primary shadow-lg" : ""}`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-primary text-primary-foreground text-xs font-medium px-3 py-1 rounded-full flex items-center gap-1">
                    <Zap className="h-3 w-3" /> Mas popular
                  </span>
                </div>
              )}
              <CardHeader className="text-center pb-2">
                <CardTitle className="text-xl">{plan.name}</CardTitle>
                <CardDescription>{plan.description}</CardDescription>
                <div className="mt-2">
                  <span className="text-3xl font-bold">{plan.price}</span>
                  <span className="text-muted-foreground">{plan.interval}</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-green-500 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Button 
                  className="w-full" 
                  variant={plan.popular ? "default" : "outline"}
                  onClick={() => handleSubscribe(plan.productId)}
                >
                  Suscribirme
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex justify-center mt-4">
          <Button variant="ghost" onClick={handleDismiss}>
            Continuar sin suscripcion
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
