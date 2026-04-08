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

export function useNetworkSetup() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<SetupStatus | null>(null);
  const [currentStep, setCurrentStep] = useState(1);

  /**
   * Fetch current setup status
   */
  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/social-connect/status");
      if (!res.ok) throw new Error("Error al obtener estado");
      const data = await res.json();
      
      setStatus({
        hasFacebook: data.facebook?.connected || false,
        hasInstagram: data.instagram?.connected || false,
        facebookPage: data.facebook?.pageName || null,
        instagramAccount: data.instagram?.username || null,
        needsSetup: !(data.facebook?.connected || false),
      });
      return data;
    } catch (error) {
      console.error("[NetworkSetup] Fetch status error:", error);
      return null;
    }
  }, []);

  /**
   * Start setup wizard - now uses simplified social-connect API
   */
  const startSetup = useCallback(async (platform: "facebook" | "instagram" = "facebook"): Promise<{ success: boolean; authUrl?: string } | null> => {
    setLoading(true);
    try {
      const res = await fetch(`/api/social-connect/start?platform=${platform}`);
      if (!res.ok) throw new Error("Error al iniciar configuración");
      const data = await res.json();

      if (data.success && data.authUrl) {
        // Open OAuth popup
        const popup = window.open(data.authUrl, "Facebook OAuth", "width=600,height=700,left=200,top=200");
        
        // Poll for completion
        const checkInterval = setInterval(() => {
          try {
            if (popup?.closed) {
              clearInterval(checkInterval);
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
    } catch (error) {
      console.error("[NetworkSetup] Start error:", error);
      const errorMessage = error instanceof Error ? error.message : "Error al iniciar configuración";
      toast.error(errorMessage);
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
      // Use the simplified social-connect API
      const res = await fetch(`/api/social-connect/start?platform=instagram`);
      if (!res.ok) throw new Error("Error al conectar Instagram");
      const data = await res.json();

      if (data.authUrl) {
        const popup = window.open(data.authUrl, "Instagram OAuth", "width=600,height=700");
        
        const checkInterval = setInterval(() => {
          try {
            if (popup?.closed) {
              clearInterval(checkInterval);
              setTimeout(() => {
                fetchStatus();
              }, 1000);
            }
          } catch {
            clearInterval(checkInterval);
          }
        }, 1000);

        return true;
      }
      return false;
    } catch (error) {
      console.error("[NetworkSetup] Connect Instagram error:", error);
      const errorMessage = error instanceof Error ? error.message : "Error al conectar Instagram";
      toast.error(errorMessage);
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
      const res = await fetch("/api/social-connect/status");
      if (!res.ok) throw new Error("Error al verificar");
      const data = await res.json();

      await fetchStatus();
      return {
        facebook: data.facebook?.connected || false,
        instagram: data.instagram?.connected || false,
        isComplete: (data.facebook?.connected || false),
      };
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
    loading,
    status,
    currentStep,
    fetchStatus,
    startSetup,
    connectInstagram,
    verifyConnections,
    skipSetup,
    completeSetup,
    resetWizard,
  };
}
