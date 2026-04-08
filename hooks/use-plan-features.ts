"use client";

import { useState, useEffect, useCallback } from "react";
import { PLAN_CONFIGS, type PlanName, type PlanConfig, getNextPlan, getFeatureName, getUpgradeMessage } from "@/lib/plan-config";

export interface SubscriptionData {
  subscription: {
    id: string;
    wooSubscriptionId: string;
    wooCustomerId: string;
    plan: PlanName;
    status: string;
    billingCycle: string;
    currentPeriodStart?: string;
    currentPeriodEnd?: string;
    nextPaymentDate?: string;
  } | null;
  plan: PlanName;
  status: string;
  message?: string;
}

export interface UsageData {
  postsThisMonth?: number;
  aiCaptionsThisMonth?: number;
  aiImagesThisMonth?: number;
  brandsCount?: number;
  usersCount?: number;
  socialAccountsCount?: number;
  libraryFilesCount?: number;
}

export function usePlanFeatures() {
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null);
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [planConfig, setPlanConfig] = useState<PlanConfig>(PLAN_CONFIGS.emprende);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch subscription data
  const fetchSubscription = useCallback(async () => {
    try {
      const res = await fetch("/api/subscription/me");
      if (!res.ok) {
        // If unauthorized, use default emprende plan
        if (res.status === 401) {
          setSubscription(null);
          setPlanConfig(PLAN_CONFIGS.emprende);
          setIsLoading(false);
          return;
        }
        throw new Error("Failed to fetch subscription");
      }
      const data = await res.json();
      setSubscription(data);

      // Load plan config
      const config = PLAN_CONFIGS[data.plan as PlanName] || PLAN_CONFIGS.emprende;
      setPlanConfig(config);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      console.error("Error fetching subscription:", errorMessage);
      setError(errorMessage);
      // Fallback to emprende plan on error
      setPlanConfig(PLAN_CONFIGS.emprende);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch usage data
  const fetchUsage = useCallback(async () => {
    try {
      const res = await fetch("/api/subscription/usage");
      if (!res.ok) {
        // If unauthorized, set null usage (not logged in)
        if (res.status === 401) {
          setUsage(null);
          return;
        }
        throw new Error("Failed to fetch usage");
      }
      const data = await res.json();
      setUsage(data.usage);
    } catch (err) {
      // Silently fail for usage errors (not critical)
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      console.debug("Usage fetch error (expected if not logged in):", errorMessage);
      setUsage(null);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchSubscription();
    fetchUsage();
  }, [fetchSubscription, fetchUsage]);

  // Check if feature is enabled
  const canAccess = useCallback((feature: keyof PlanConfig['features']) => {
    const featureValue = planConfig.features[feature];
    
    // Boolean features
    if (typeof featureValue === 'boolean') {
      return featureValue;
    }
    
    // Features with levels (aiAssistant: false | 'basic' | 'full')
    if (featureValue === 'basic' || featureValue === 'full') {
      return true;
    }
    
    return false;
  }, [planConfig]);

  // Check usage limit
  const canUseWithLimit = useCallback((
    limitKey: keyof PlanConfig['limits']
  ): { allowed: boolean; current: number; limit: number | null; percentage: number } => {
    const limit = planConfig.limits[limitKey];
    
    // Map limit keys to usage keys
    const usageKeyMap: Record<string, keyof UsageData> = {
      maxPostsPerMonth: 'postsThisMonth',
      aiCaptionsPerMonth: 'aiCaptionsThisMonth',
      aiImagesPerMonth: 'aiImagesThisMonth',
      maxBrands: 'brandsCount',
      maxUsers: 'usersCount',
      maxSocialAccounts: 'socialAccountsCount',
      libraryFiles: 'libraryFilesCount',
    };
    
    const usageKeyValue = usageKeyMap[limitKey];
    const current = usage?.[usageKeyValue as keyof UsageData] as number | undefined;
    const currentCount = current || 0;
    
    // null means unlimited
    if (limit === null) {
      return { allowed: true, current: currentCount, limit: null, percentage: 0 };
    }
    
    const percentage = limit > 0 ? (currentCount / limit) * 100 : 0;
    
    return {
      allowed: currentCount < limit,
      current: currentCount,
      limit,
      percentage: Math.min(100, percentage),
    };
  }, [planConfig, usage]);

  // Get upgrade URL
  const getUpgradeUrl = useCallback((feature?: string) => {
    const url = '/billing/upgrade';
    return feature ? `${url}?feature=${feature}` : url;
  }, []);

  // Get next plan
  const nextPlan = useCallback((): PlanName | null => {
    return getNextPlan(planConfig.id);
  }, [planConfig.id]);

  // Get feature display name
  const getFeatureDisplayName = useCallback((feature: string) => {
    return getFeatureName(feature);
  }, []);

  // Get upgrade message
  const getFeatureUpgradeMessage = useCallback((feature: string) => {
    const next = nextPlan();
    if (!next) return '';
    return getUpgradeMessage(feature, next);
  }, [nextPlan]);

  // Refresh data
  const refresh = useCallback(() => {
    fetchSubscription();
    fetchUsage();
  }, [fetchSubscription, fetchUsage]);

  return {
    // Data
    subscription,
    usage,
    planConfig,
    planName: planConfig.id,
    isLoading,
    error,
    
    // Feature checks
    canAccess,
    canUseWithLimit,
    
    // Upgrade helpers
    getUpgradeUrl,
    nextPlan,
    getFeatureDisplayName,
    getFeatureUpgradeMessage,
    
    // Actions
    refresh,
  };
}
