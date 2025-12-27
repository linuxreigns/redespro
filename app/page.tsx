"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useOnboarding } from "@/lib/onboarding-context"

export default function Home() {
  const router = useRouter()
  const { data } = useOnboarding()

  useEffect(() => {
    if (!data.onboardingCompleted) {
      router.push("/onboarding")
    } else {
      router.push("/dashboard")
    }
  }, [data.onboardingCompleted, router])

  return null
}
