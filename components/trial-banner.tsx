"use client";

import { useState } from "react";
import { useSubscription, getTrialStatusLabel } from "@/hooks/use-subscription";
import { Button } from "@/components/ui/button";
import { Clock, X, Sparkles } from "lucide-react";
import Link from "next/link";

export function TrialBanner() {
  const { trial, hasSubscription, subscription, isLoading } = useSubscription();
  const [dismissed, setDismissed] = useState(false);

  if (isLoading || dismissed) return null;

  const hasActiveSubscription = hasSubscription && subscription?.status === "active";
  if (hasActiveSubscription) return null;

  if (!trial) return null;

  const status = getTrialStatusLabel(trial);

  if (trial.isExpired) {
    return (
      <div className="bg-gradient-to-r from-red-500 to-red-600 text-white px-4 py-3 shadow-lg">
        <div className="container mx-auto flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <Clock className="h-5 w-5" />
            <div>
              <p className="font-medium">Tu periodo de prueba ha terminado</p>
              <p className="text-sm text-red-100">Suscribete para continuar usando todas las funciones</p>
            </div>
          </div>
          <Link href="/facturacion">
            <Button variant="secondary" size="sm" className="bg-white text-red-600 hover:bg-red-50">
              <Sparkles className="mr-2 h-4 w-4" />
              Ver planes
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (trial.daysRemaining <= 7) {
    return (
      <div className="bg-gradient-to-r from-orange-500 to-amber-500 text-white px-4 py-3 shadow-lg">
        <div className="container mx-auto flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <Clock className="h-5 w-5" />
            <div>
              <p className="font-medium">Quedan {trial.daysRemaining} dias de tu prueba gratuita</p>
              <p className="text-sm text-orange-100">Suscribete ahora y no pierdas acceso</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/facturacion">
              <Button variant="secondary" size="sm" className="bg-white text-orange-600 hover:bg-orange-50">
                <Sparkles className="mr-2 h-4 w-4" />
                Ver planes
              </Button>
            </Link>
            <Button 
              variant="ghost" 
              size="icon" 
              className="text-white hover:bg-orange-400"
              onClick={() => setDismissed(true)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-4 py-2">
      <div className="container mx-auto flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2 text-sm">
          <Clock className="h-4 w-4" />
          <span>Prueba gratuita: {trial.daysRemaining} dias restantes</span>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/facturacion">
            <Button variant="ghost" size="sm" className="text-white hover:bg-blue-400 text-xs">
              Ver planes
            </Button>
          </Link>
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-white hover:bg-blue-400 h-6 w-6"
            onClick={() => setDismissed(true)}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      </div>
    </div>
  );
}
