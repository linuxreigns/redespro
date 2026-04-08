"use client";

import { Button } from "@/components/ui/button";
import { Instagram, Facebook } from "lucide-react";

interface ConnectSocialButtonProps {
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
  disabled?: boolean;
}

/**
 * ConnectInstagramButton Component
 *
 * Inicia el flujo OAuth usando el backend (`/api/social-connect/start`)
 * para evitar valores hardcodeados de app id, redirect URI o scopes en frontend.
 *
 * @see https://developers.facebook.com/docs/instagram-platform/instagram-graph-api
 */
export function ConnectInstagramButton({
  variant = "default",
  size = "default",
  className,
  disabled = false,
}: ConnectSocialButtonProps) {
  const handleConnect = async () => {
    try {
      const res = await fetch("/api/social-connect/start?platform=instagram");
      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.authUrl) {
        throw new Error(data?.error || "No se pudo iniciar la conexión");
      }

      window.location.href = data.authUrl;
    } catch (error) {
      console.error("[ConnectInstagramButton] OAuth start failed:", error);
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      onClick={() => {
        void handleConnect();
      }}
      disabled={disabled}
    >
      <Instagram className="mr-2 h-4 w-4" />
      Conectar Instagram
    </Button>
  );
}

/**
 * ConnectFacebookButton Component
 *
 * Inicia el flujo OAuth usando el backend (`/api/social-connect/start`)
 * para mantener configuración centralizada en servidor.
 */
export function ConnectFacebookButton({
  variant = "default",
  size = "default",
  className,
  disabled = false,
}: ConnectSocialButtonProps) {
  const handleConnect = async () => {
    try {
      const res = await fetch("/api/social-connect/start?platform=facebook");
      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.authUrl) {
        throw new Error(data?.error || "No se pudo iniciar la conexión");
      }

      window.location.href = data.authUrl;
    } catch (error) {
      console.error("[ConnectFacebookButton] OAuth start failed:", error);
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      onClick={() => {
        void handleConnect();
      }}
      disabled={disabled}
    >
      <Facebook className="mr-2 h-4 w-4" />
      Conectar Facebook
    </Button>
  );
}
