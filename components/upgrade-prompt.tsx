"use client";

import { useState } from "react";
import { usePlanFeatures } from "@/hooks/use-plan-features";
import { Lock, TrendingUp, X, CheckCircle2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

interface UpgradePromptProps {
  feature?: string;
  limitCheck?: { allowed: boolean; current: number; limit: number | null; percentage: number } | null;
  fallback?: React.ReactNode;
  mode?: 'modal' | 'inline' | 'tooltip';
  onClose?: () => void;
}

export function UpgradePrompt({
  feature,
  limitCheck,
  fallback,
  mode = 'inline',
  onClose,
}: UpgradePromptProps) {
  const { nextPlan, getFeatureDisplayName, getFeatureUpgradeMessage, planConfig } = usePlanFeatures();
  const [open, setOpen] = useState(true);
  
  const next = nextPlan();
  const featureName = feature ? getFeatureDisplayName(feature) : '';
  const upgradeMessage = feature ? getFeatureUpgradeMessage(feature) : '';
  
  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen && onClose) {
      onClose();
    }
  };
  
  const getLimitMessage = () => {
    if (!limitCheck) return '';
    
    if (limitCheck.limit === null) {
      return 'Ilimitado';
    }
    
    return `${limitCheck.current} / ${limitCheck.limit}`;
  };
  
  const renderContent = () => (
    <div className="flex flex-col items-center text-center space-y-4">
      {/* Icon */}
      <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
        <Lock className="h-8 w-8 text-primary" />
      </div>
      
      {/* Title */}
      <div>
        {featureName && (
          <h4 className="font-semibold text-lg mb-1">{featureName}</h4>
        )}
        
        {limitCheck && !limitCheck.allowed && (
          <p className="text-sm text-muted-foreground">
            Límite alcanzado: {getLimitMessage()}
          </p>
        )}
      </div>
      
      {/* Upgrade message */}
      {next && (
        <div className="bg-muted/50 rounded-lg p-4 w-full">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium">
              Disponible en {next.toUpperCase()}
            </span>
          </div>
          
          {upgradeMessage && (
            <p className="text-sm text-muted-foreground">
              {upgradeMessage}
            </p>
          )}
          
          {/* Plan benefits */}
          <div className="mt-3 space-y-1 text-left">
            {next === 'crece' && (
              <>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span>120 posts/mes (vs 30)</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span>100 captions IA (vs 20)</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span>3 usuarios (vs 1)</span>
                </div>
              </>
            )}
            {next === 'domina' && (
              <>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span>Posts ilimitados</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span>Marcas ilimitadas</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span>Soporte prioritario</span>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      
      {/* Actions */}
      <div className="flex gap-2 w-full">
        {mode !== 'modal' && (
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            className="flex-1"
          >
            Continuar
          </Button>
        )}
        <Button asChild className="flex-1">
          <a href={`/billing/upgrade${feature ? `?feature=${feature}` : ''}`}>
            {next ? `Upgrade a ${next.toUpperCase()}` : 'Ver Planes'}
            <ArrowRight className="h-4 w-4 ml-2" />
          </a>
        </Button>
      </div>
      
      {/* Pricing info */}
      {next && (
        <p className="text-xs text-muted-foreground">
          Desde ${(next === 'crece' ? 50 : 100)}/mes
        </p>
      )}
    </div>
  );
  
  // Modal mode
  if (mode === 'modal') {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Función no disponible</DialogTitle>
            <DialogDescription>
              {limitCheck && !limitCheck.allowed
                ? 'Has alcanzado el límite de tu plan actual.'
                : 'Esta función está disponible en planes superiores.'}
            </DialogDescription>
          </DialogHeader>
          {renderContent()}
        </DialogContent>
      </Dialog>
    );
  }
  
  // Inline mode (default)
  return (
    <div className="flex flex-col items-center justify-center p-6 text-center border-2 border-dashed border-muted-foreground/25 rounded-lg bg-muted/30">
      {renderContent()}
    </div>
  );
}
