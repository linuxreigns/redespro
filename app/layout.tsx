import type React from "react"
import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"
import { OnboardingProvider } from "@/lib/onboarding-context"
import { ServiceWorkerRegistration } from "@/components/service-worker-registration"

const _geist = Geist({ subsets: ["latin"] })
const _geistMono = Geist_Mono({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Redes Pro - Gestor de Marketing IA para Redes Sociales",
  description: "Automatiza tu marketing en Instagram y Facebook con inteligencia artificial para tu negocio en Panamá",
  generator: "v0.app",
  icons: {
    icon: "/logo-redes-pro.png",
    apple: "/logo-redes-pro.png",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Redes Pro",
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#1e3a8a",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es">
      <body className={`font-sans antialiased`}>
        <OnboardingProvider>{children}</OnboardingProvider>
        <Analytics />
        <ServiceWorkerRegistration />
      </body>
    </html>
  )
}
