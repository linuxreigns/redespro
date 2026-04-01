"use client";

import { usePlanFeatures } from "@/hooks/use-plan-features";
import { Progress } from "@/components/ui/progress";
import { AlertCircle, CheckCircle2 } from "lucide-react";

interface UsageMeterProps {
  /** Limit key to display (e.g., 'maxPostsPerMonth', 'aiCaptionsPerMonth') */
  limitKey: keyof ReturnType<typeof usePlanFeatures> extends { canUseWithLimit: (key: infer K) => any } ? K : string;
  
  /** Label to display */
  label?: string;
  
  /** Show percentage (default: true) */
  showPercentage?: boolean;
  
  /** Show warning when near limit (default: true) */
  showWarning?: boolean;
  
  /** Warning threshold percentage (default: 80) */
  warningThreshold?: number;
  
  /** Custom className */
  className?: string;
}

/**
 * Usage Meter Component
 * Displays usage progress for a specific limit
 * 
 * @example
 * <UsageMeter limitKey="maxPostsPerMonth" label="Posts este mes" />
 */
export function UsageMeter({
  limitKey,
  label,
  showPercentage = true,
  showWarning = true,
  warningThreshold = 80,
  className,
}: UsageMeterProps) {
  const { canUseWithLimit, planConfig } = usePlanFeatures();
  const limitCheck = canUseWithLimit(limitKey as any);
  
  const { current, limit, percentage, allowed } = limitCheck;
  
  // Unlimited
  if (limit === null) {
    return (
      <div className={className}>
        {label && (
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-medium">{label}</span>
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <span className="text-xs text-green-600">Ilimitado</span>
          </div>
        )}
        <Progress value={100} className="h-2" indicatorClassName="bg-green-600" />
      </div>
    );
  }
  
  // Determine color based on usage
  const isWarning = percentage >= warningThreshold;
  const isOver = !allowed;
  
  const progressColor = isOver
    ? 'bg-red-600'
    : isWarning
    ? 'bg-yellow-600'
    : 'bg-primary';
  
  return (
    <div className={className}>
      {label && (
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">{label}</span>
            {isWarning && showWarning && (
              <AlertCircle className="h-4 w-4 text-yellow-600" />
            )}
          </div>
          {showPercentage && (
            <span className="text-xs text-muted-foreground">
              {current} / {limit}
              {isWarning && <span className="text-yellow-600 ml-1">(Casi lleno)</span>}
              {isOver && <span className="text-red-600 ml-1">(Límite alcanzado)</span>}
            </span>
          )}
        </div>
      )}
      <Progress value={percentage} className="h-2" indicatorClassName={progressColor} />
      {isOver && (
        <p className="text-xs text-red-600 mt-1">
          Límite alcanzado. Upgrade para continuar.
        </p>
      )}
    </div>
  );
}

/**
 * Usage Summary Component
 * Displays all usage meters in a compact format
 */
export function UsageSummary() {
  const { planConfig } = usePlanFeatures();
  
  return (
    <div className="space-y-4 p-4 border rounded-lg bg-card">
      <h3 className="font-semibold text-sm">Uso del Plan {planConfig.name}</h3>
      
      <div className="space-y-3">
        <UsageMeter
          limitKey="maxPostsPerMonth"
          label="Posts publicados"
          className="text-sm"
        />
        <UsageMeter
          limitKey="aiCaptionsPerMonth"
          label="Captions con IA"
          className="text-sm"
        />
        <UsageMeter
          limitKey="aiImagesPerMonth"
          label="Imágenes con IA"
          className="text-sm"
        />
      </div>
      
      {planConfig.id !== 'domina' && (
        <a
          href="/billing/upgrade"
          className="block text-center text-xs text-primary hover:underline mt-2"
        >
          Upgrade para más capacidad →
        </a>
      )}
    </div>
  );
}

/**
 * Usage Alert Component
 * Shows alert when near or over limit
 */
export function UsageAlert({ limitKey }: { limitKey: string }) {
  const { canUseWithLimit } = usePlanFeatures();
  const limitCheck = canUseWithLimit(limitKey as any);
  
  const { percentage, allowed, current, limit } = limitCheck;
  
  // Don't show if unlimited or under threshold
  if (limit === null || percentage < 80) {
    return null;
  }
  
  return (
    <div className={`p-3 rounded-lg border ${!allowed ? 'bg-red-50 border-red-200' : 'bg-yellow-50 border-yellow-200'}`}>
      <div className="flex items-center gap-2">
        <AlertCircle className={`h-4 w-4 ${!allowed ? 'text-red-600' : 'text-yellow-600'}`} />
        <div className="flex-1">
          <p className={`text-sm font-medium ${!allowed ? 'text-red-800' : 'text-yellow-800'}`}>
            {allowed
              ? `Casi alcanzas el límite de ${current}/${limit}`
              : 'Límite alcanzado'}
          </p>
          {!allowed && (
            <a href="/billing/upgrade" className="text-xs text-red-600 hover:underline">
              Upgrade para continuar →
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
