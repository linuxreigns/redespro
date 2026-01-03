"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"

export interface OnboardingData {
  businessProfile: {
    businessType: string
    businessDescription: string
    city: string
    objective: "mensajes" | "visitas" | "ventas"
    whatsappActive: boolean
  }
  brandRules: {
    tone: "cercano" | "profesional"
    ctaPreference: "whatsapp" | "dm" | "agenda" | "website"
    excludedWords: string[]
  }
  contentSource: {
    type: "existing" | "upload"
    uploadedFiles: string[]
  }
  contentLibrary: {
    hasPhotos: boolean
    hasPromotion: boolean
    hasLogo: boolean
  }
  onboardingCompleted: boolean
  businessName: string
}

const defaultOnboardingData: OnboardingData = {
  businessProfile: {
    businessType: "cafeteria",
    businessDescription: "Café artesanal con especialidades panameñas",
    city: "Ciudad de Panamá Centro",
    objective: "mensajes",
    whatsappActive: true,
  },
  brandRules: {
    tone: "cercano",
    ctaPreference: "whatsapp",
    excludedWords: [],
  },
  contentSource: {
    type: "existing",
    uploadedFiles: [],
  },
  contentLibrary: {
    hasPhotos: true,
    hasPromotion: false,
    hasLogo: false,
  },
  onboardingCompleted: false,
  businessName: "Café Panamá Centro",
}

interface OnboardingContextType {
  data: OnboardingData
  updateBusinessProfile: (profile: Partial<OnboardingData["businessProfile"]>) => void
  updateBrandRules: (rules: Partial<OnboardingData["brandRules"]>) => void
  updateContentSource: (source: Partial<OnboardingData["contentSource"]>) => void
  updateContentLibrary: (library: Partial<OnboardingData["contentLibrary"]>) => void
  completeOnboarding: (businessName: string) => void
  updateFullProfile: (updates: {
    businessName: string
    businessProfile: Partial<OnboardingData["businessProfile"]>
    brandRules: Partial<OnboardingData["brandRules"]>
  }) => void
  resetOnboarding: () => void
}

const OnboardingContext = createContext<OnboardingContextType | undefined>(undefined)

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<OnboardingData>(defaultOnboardingData)

  // Load from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem("onboarding-data")
    if (stored) {
      try {
        setData(JSON.parse(stored))
      } catch (e) {
        console.error("[v0] Failed to parse onboarding data", e)
      }
    }
  }, [])

  // Save to localStorage whenever data changes
  useEffect(() => {
    localStorage.setItem("onboarding-data", JSON.stringify(data))
  }, [data])

  const updateBusinessProfile = (profile: Partial<OnboardingData["businessProfile"]>) => {
    setData((prev) => ({
      ...prev,
      businessProfile: { ...prev.businessProfile, ...profile },
    }))
  }

  const updateBrandRules = (rules: Partial<OnboardingData["brandRules"]>) => {
    setData((prev) => ({
      ...prev,
      brandRules: { ...prev.brandRules, ...rules },
    }))
  }

  const updateContentSource = (source: Partial<OnboardingData["contentSource"]>) => {
    setData((prev) => ({
      ...prev,
      contentSource: { ...prev.contentSource, ...source },
    }))
  }

  const updateContentLibrary = (library: Partial<OnboardingData["contentLibrary"]>) => {
    setData((prev) => ({
      ...prev,
      contentLibrary: { ...prev.contentLibrary, ...library },
    }))
  }

  const completeOnboarding = (businessName: string) => {
    setData((prev) => ({
      ...prev,
      businessName,
      onboardingCompleted: true,
    }))
  }

  const updateFullProfile = (updates: {
    businessName: string
    businessProfile: Partial<OnboardingData["businessProfile"]>
    brandRules: Partial<OnboardingData["brandRules"]>
  }) => {
    setData((prev) => ({
      ...prev,
      businessName: updates.businessName,
      businessProfile: { ...prev.businessProfile, ...updates.businessProfile },
      brandRules: { ...prev.brandRules, ...updates.brandRules },
    }))
  }

  const resetOnboarding = () => {
    setData(defaultOnboardingData)
    localStorage.removeItem("onboarding-data")
  }

  return (
    <OnboardingContext.Provider
      value={{
        data,
        updateBusinessProfile,
        updateBrandRules,
        updateContentSource,
        updateContentLibrary,
        completeOnboarding,
        updateFullProfile,
        resetOnboarding,
      }}
    >
      {children}
    </OnboardingContext.Provider>
  )
}

export function useOnboarding() {
  const context = useContext(OnboardingContext)
  if (!context) {
    throw new Error("useOnboarding must be used within OnboardingProvider")
  }
  return context
}
