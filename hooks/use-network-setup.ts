"use client";

import { useState, useCallback } from "react";
import { toast } from "sonner";

export interface SetupStatus {
  hasFacebook: boolean;
  hasInstagram: boolean;
  facebookPage: string | null;
  instagramAccount: string | null;
  needsSetup: boolean;
}

export interface SetupResult {
  success: boolean;
  sessionId?: string;
  oauthUrl?: string;
  step?: number;
  platform?: string;
  pageName?: string;
  error?: string;
}

export function useNetworkSetup() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<SetupStatus | null>(null);
  const [currentStep, setCurrentStep] = useState(1);

  /**
   * Fetch current setup status
   */
  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/network-setup/status");
      if (!res.ok) throw new Error("Error al obtener estado");
      const data = await res.json();
      setStatus(data);
      return data;
    } catch (error) {
      console.error("[NetworkSetup] Fetch status error:", error);
      return null;
    }
  }, []);

  /**
   * Start setup wizard
   */
  const startSetup = useCallback(async (platform: "facebook" | "instagram" = "facebook"): Promise<SetupResult | null> => {
    setLoading(true);
    try {
      const res = await fetch(`/api/network-setup/start?platform=${platform}`);
      if (!res.ok) throw new Error("Error al iniciar configuración");
      const data = await res.json();
      
      if (data.success && data.oauthUrl) {
        // Open OAuth popup
        const popup = window.open(
          data.oauthUrl,
          "Facebook OAuth",
          "width=600,height=700,left=200,top=200"
        );

        // Poll for completion
        const checkInterval = setInterval(() => {
          try {
            if (popup?.closed) {
              clearInterval(checkInterval);
              // Reload status after popup closes
              setTimeout(() => {
                fetchStatus();
                setCurrentStep(2);
              }, 1000);
            }
          } catch {
            clearInterval(checkInterval);
          }
        }, 1000);

        setCurrentStep(2);
        return data;
      }
      
      return data;
    } catch (error: any) {
      console.error("[NetworkSetup] Start error:", error);
      toast.error(error.message || "Error al iniciar configuración");
      return null;
    } finally {
      setLoading(false);
    }
  }, [fetchStatus]);

  /**
   * Connect Instagram after Facebook is connected
   */
  const connectInstagram = useCallback(async (facebookPageId: string): Promise<boolean> => {
    setLoading(true);
    try {
      const res = await fetch("/api/network-setup/connect-instagram", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ facebookPageId }),
      });
      
      if (!res.ok) throw new Error("Error al conectar Instagram");
      const result = await res.json();
      
      if (result.success) {
        toast.success("Instagram conectado exitosamente");
        await fetchStatus();
        setCurrentStep(3);
        return true;
      } else {
        toast.error(result.error || "Error al conectar Instagram");
        return false;
      }
    } catch (error: any) {
      console.error("[NetworkSetup] Connect Instagram error:", error);
      toast.error(error.message || "Error al conectar Instagram");
      return false;
    } finally {
      setLoading(false);
    }
  }, [fetchStatus]);

  /**
   * Verify all connections
   */
  const verifyConnections = useCallback(async (): Promise<{ facebook: boolean; instagram: boolean; isComplete: boolean } | null> => {
    try {
      const res = await fetch("/api/network-setup/verify");
      if (!res.ok) throw new Error("Error al verificar");
      const data = await res.json();
      
      if (data.success) {
        await fetchStatus();
        return {
          facebook: data.facebook,
          instagram: data.instagram,
          isComplete: data.isComplete,
        };
      }
      return null;
    } catch (error) {
      console.error("[NetworkSetup] Verify error:", error);
      return null;
    }
  }, [fetchStatus]);

  /**
   * Skip setup for now
   */
  const skipSetup = useCallback(() => {
    setCurrentStep(99);
    toast.info("Puedes configurar tus redes más tarde desde el menú");
  }, []);

  /**
   * Complete setup
   */
  const completeSetup = useCallback(() => {
    setCurrentStep(100);
    toast.success("¡Configuración completada!");
  }, []);

  /**
   * Reset wizard
   */
  const resetWizard = useCallback(() => {
    setCurrentStep(1);
  }, []);

  return {
    // State
    loading,
    status,
    currentStep,
    
    // Actions
    fetchStatus,
    startSetup,
    connectInstagram,
    verifyConnections,
    skipSetup,
    completeSetup,
    resetWizard,
  };
}
