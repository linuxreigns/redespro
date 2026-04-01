"use client";

import { useState } from "react";
import { usePlanFeatures } from "@/hooks/use-plan-features";
import { UpgradePrompt } from "./upgrade-prompt";

interface FeatureGateProps {
  /** Feature key to check (e.g., 'multiBrand', 'advancedReports') */
  feature: string;
  
  /** Limit key to check usage against (e.g., 'maxPostsPerMonth') */
  limitKey?: string;
  
  /** Children to render if feature is accessible */
  children: React.ReactNode;
  
  /** Fallback to render if feature is locked (optional) */
  fallback?: React.ReactNode;
  
  /** Show teaser/upgrade prompt if locked (default: true) */
  showTeaser?: boolean;
  
  /** Mode: 'modal' | 'inline' | 'tooltip' | 'none' */
  mode?: 'modal' | 'inline' | 'tooltip' | 'none';
}

/**
 * Feature Gate Component
 * 
 * Controls access to features based on user's plan.
 * Shows upgrade prompt if feature is locked.
 * 
 * @example
 * // Simple feature gate
 * <FeatureGate feature="multiBrand">
 *   <MultiBrandSelector />
 * </FeatureGate>
 * 
 * @example
 * // With usage limit
 * <FeatureGate feature="aiImages" limitKey="aiImagesPerMonth">
 *   <GenerateImageButton />
 * </FeatureGate>
 * 
 * @example
 * // With custom fallback
 * <FeatureGate feature="advancedReports" fallback={<BasicReports />}>
 *   <AdvancedReports />
 * </FeatureGate>
 */
export function FeatureGate({
  feature,
  limitKey,
  children,
  fallback,
  showTeaser = true,
  mode = 'inline',
}: FeatureGateProps) {
  const { canAccess, canUseWithLimit } = usePlanFeatures();
  
  // Check feature access
  const hasAccess = canAccess(feature as any);
  
  // Check usage limit
  const limitCheck = limitKey ? canUseWithLimit(limitKey as any) : null;
  const withinLimit = limitCheck ? limitCheck.allowed : true;
  
  // Render children if allowed
  if (hasAccess && withinLimit) {
    return <>{children}</>;
  }
  
  // Render fallback if provided and no teaser
  if (!showTeaser) {
    return fallback ? <>{fallback}</> : null;
  }

  if (mode === 'none') {
    return fallback ? <>{fallback}</> : null;
  }
  
  // Render upgrade prompt
  return (
    <UpgradePrompt
      feature={feature}
      limitCheck={limitCheck}
      fallback={fallback}
      mode={mode}
    />
  );
}

/**
 * Feature Gate Badge Component
 * Shows a badge indicating feature availability
 */
export function FeatureBadge({ feature }: { feature: string }) {
  const { canAccess, planConfig } = usePlanFeatures();
  const hasAccess = canAccess(feature as any);
  
  if (hasAccess) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
        Disponible
      </span>
    );
  }
  
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
      {planConfig.id === 'emprende' ? 'En CRECE' : 'En DOMINA'}
    </span>
  );
}

/**
 * Feature Gate Button Component
 * Disables button and shows upgrade prompt on click if feature is locked
 */
interface FeatureButtonProps {
  feature: string;
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
}

export function FeatureButton({
  feature,
  children,
  onClick,
  className,
  disabled,
}: FeatureButtonProps) {
  const { canAccess } = usePlanFeatures();
  const hasAccess = canAccess(feature as any);
  const [showPrompt, setShowPrompt] = useState(false);
  
  const handleClick = () => {
    if (!hasAccess) {
      setShowPrompt(true);
      return;
    }
    onClick?.();
  };
  
  return (
    <>
      <button
        onClick={handleClick}
        disabled={!hasAccess || disabled}
        className={`${className} ${!hasAccess ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {children}
      </button>
      
      {showPrompt && (
        <UpgradePrompt
          feature={feature}
          mode="modal"
          onClose={() => setShowPrompt(false)}
        />
      )}
    </>
  );
}
