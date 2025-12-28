"use client";

import { useState, useEffect } from "react";

interface SubscriptionData {
  id: string;
  plan: "starter" | "pro";
  interval: "monthly" | "annual";
  status: "active" | "pending" | "on_hold" | "cancelled" | "expired";
  priceAmount: number | null;
  currency: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelAt: string | null;
}

interface TrialData {
  startedAt: string;
  endsAt: string;
  daysRemaining: number;
  isExpired: boolean;
  isActive: boolean;
}

interface PlanInfo {
  productId: number;
  plan: string;
  interval: string;
  name: string;
  price: number;
}

interface SubscriptionResponse {
  hasSubscription: boolean;
  subscription: SubscriptionData | null;
  trial: TrialData | null;
  plans: PlanInfo[];
}

export function useSubscription() {
  const [data, setData] = useState<SubscriptionResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchSubscription() {
      try {
        const response = await fetch("/api/billing/subscription", {
          credentials: "include",
        });

        if (response.status === 401) {
          setData(null);
          setIsLoading(false);
          return;
        }

        if (!response.ok) {
          throw new Error("Failed to fetch subscription");
        }

        const result = await response.json();
        setData(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setIsLoading(false);
      }
    }

    fetchSubscription();
  }, []);

  return {
    subscription: data?.subscription || null,
    hasSubscription: data?.hasSubscription || false,
    trial: data?.trial || null,
    plans: data?.plans || [],
    isLoading,
    error,
    refetch: () => {
      setIsLoading(true);
      setError(null);
    },
  };
}

export function getTrialStatusLabel(trial: TrialData | null): { label: string; color: string } {
  if (!trial) return { label: "", color: "" };
  
  if (trial.isExpired) {
    return { label: "Prueba expirada", color: "text-red-600 bg-red-100" };
  }
  
  if (trial.daysRemaining <= 7) {
    return { label: `${trial.daysRemaining} días restantes`, color: "text-orange-600 bg-orange-100" };
  }
  
  return { label: `${trial.daysRemaining} días restantes`, color: "text-blue-600 bg-blue-100" };
}

export function formatPlanName(plan: string, interval: string): string {
  const planName = plan === "pro" ? "Pro" : "Starter";
  const intervalName = interval === "annual" ? "Anual" : "Mensual";
  return `Plan ${planName} ${intervalName}`;
}

export function formatPrice(amount: number | null, currency: string | null): string {
  if (!amount) return "$0";
  const value = amount / 100;
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: currency || "USD",
  }).format(value);
}

export function formatDate(dateString: string | null): string {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString("es-MX", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function getStatusLabel(status: string): { label: string; color: string } {
  switch (status) {
    case "active":
      return { label: "Activa", color: "text-green-600 bg-green-100" };
    case "pending":
      return { label: "Pendiente", color: "text-yellow-600 bg-yellow-100" };
    case "on_hold":
      return { label: "En espera", color: "text-orange-600 bg-orange-100" };
    case "cancelled":
      return { label: "Cancelada", color: "text-red-600 bg-red-100" };
    case "expired":
      return { label: "Expirada", color: "text-gray-600 bg-gray-100" };
    default:
      return { label: status, color: "text-gray-600 bg-gray-100" };
  }
}
