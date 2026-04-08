"use client";

import { Button } from "@/components/ui/button";
import { Facebook, Instagram } from "lucide-react";

interface ConnectInstagramButtonProps {
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
  disabled?: boolean;
}

export function ConnectInstagramButton({
  variant = "default",
  size = "default",
  className,
  disabled = false,
}: ConnectInstagramButtonProps) {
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

export function ConnectFacebookButton({
  variant = "default",
  size = "default",
  className,
  disabled = false,
}: ConnectInstagramButtonProps) {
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
