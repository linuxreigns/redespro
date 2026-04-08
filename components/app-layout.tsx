"use client"

import { type ReactNode, useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  FileText,
  Calendar,
  Sparkles,
  BarChart3,
  CreditCard,
  Menu,
  User,
  ChevronDown,
  LinkIcon,
  LogOut,
  Settings,
  Target,
  Image as ImageIcon,
  Users,
  Building,
  CheckCircle2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { useOnboarding } from "@/lib/onboarding-context"
import { useAuth } from "@/hooks/use-auth"
import { usePlanFeatures } from "@/hooks/use-plan-features"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import NextImage from "next/image"
import { NotificationPrompt } from "@/components/notification-prompt"
import { NotificationButton } from "@/components/notification-button"
import { FeatureGate } from "@/components/feature-gate"
import { csrfFetch } from "@/hooks/use-csrf"
import { toast } from "sonner"

interface NavItem {
  name: string;
  href: string;
  icon: any;
  badge?: string;
  feature?: 'multiBrand' | 'multiUser' | 'advancedReports' | 'apiAccess' | 'teamManagement';
  plan?: 'emprende' | 'crece' | 'domina';
}

const navigation: NavItem[] = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Plan de Marketing", href: "/plan", icon: FileText },
  { name: "Calendario", href: "/calendario", icon: Calendar },
  { name: "Estrategia", href: "/estrategia", icon: Target },
  { name: "Biblioteca", href: "/biblioteca", icon: ImageIcon },
  { name: "Recomendaciones IA", href: "/recomendaciones", icon: Sparkles },
  { name: "Reportes", href: "/reportes", icon: BarChart3 },
  { name: "Conectar Redes", href: "/conectar-redes", icon: LinkIcon },
  { name: "Contexto IA", href: "/contexto-perfil", icon: Building },
  { name: "Plan y Facturación", href: "/facturacion", icon: CreditCard },
]

export function AppLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const [mounted, setMounted] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { data } = useOnboarding()
  const { user, logout } = useAuth()
  const { planConfig, canAccess } = usePlanFeatures()
  const [activeFacebookPageName, setActiveFacebookPageName] = useState<string | null>(null)
  const [facebookPages, setFacebookPages] = useState<Array<{ id: string; name: string; selected: boolean }>>([])
  const [isSwitchingPage, setIsSwitchingPage] = useState(false)

  const userName = user?.firstName
    ? `${user.firstName}${user.lastName ? ` ${user.lastName}` : ""}`
    : user?.email || "Usuario"

  const userInitials = user?.firstName
    ? user.firstName.charAt(0).toUpperCase()
    : user?.email?.charAt(0).toUpperCase() || "U"

  const handleLogout = async () => {
    await logout()
    window.location.href = "/login"
  }

  const loadActiveFacebookPage = async () => {
    try {
      const [statusRes, pagesRes] = await Promise.all([
        fetch("/api/social-connect/status?_ts=" + Date.now(), {
          credentials: "include",
          cache: "no-store",
        }),
        fetch("/api/social-connect/pages?platform=facebook&_ts=" + Date.now(), {
          credentials: "include",
          cache: "no-store",
        }),
      ])

      if (statusRes.ok) {
        const statusData = await statusRes.json()
        setActiveFacebookPageName(statusData?.facebook?.pageName || null)
      } else {
        setActiveFacebookPageName(null)
      }

      if (pagesRes.ok) {
        const pagesData = await pagesRes.json()
        setFacebookPages(pagesData?.pages || [])
      } else {
        setFacebookPages([])
      }
    } catch {
      setActiveFacebookPageName(null)
      setFacebookPages([])
    }
  }

  const handleSwitchFacebookPage = async (pageId: string) => {
    try {
      setIsSwitchingPage(true)
      const res = await csrfFetch("/api/social-connect/facebook/select-page", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ pageId }),
      })

      const result = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(result?.error || "No se pudo cambiar la página")
      }

      toast.success("Página de Facebook actualizada")
      await loadActiveFacebookPage()
      window.location.reload()
    } catch (error) {
      const message = error instanceof Error ? error.message : "Error al cambiar página"
      toast.error(message)
    } finally {
      setIsSwitchingPage(false)
    }
  }

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    void loadActiveFacebookPage()
  }, [])

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Top Bar */}
      <header className="sticky top-0 z-50 border-b bg-card">
        <div className="flex h-16 items-center gap-4 px-4 lg:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSidebarOpen(!sidebarOpen)}>
            <Menu className="h-5 w-5" />
          </Button>

          <div className="flex items-center gap-3">
            <NextImage src="/logo-redes-pro.png" alt="Redes Pro" width={32} height={32} className="h-8 w-8" />
            <div className="flex flex-col">
              <span className="text-base font-bold leading-tight">Redes Pro</span>
              <span className="hidden text-xs text-muted-foreground sm:inline">Instagram + Facebook (Panamá)</span>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-4">
            {mounted ? (
              <NotificationButton />
            ) : (
              <div className="h-9 w-9" aria-hidden />
            )}

            {mounted ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="hidden gap-2 md:flex bg-transparent">
                    <span className="text-sm">{activeFacebookPageName || data.businessName}</span>
                    <ChevronDown className="h-4 w-4 opacity-50" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  {facebookPages.length > 0 ? (
                    facebookPages.map((page) => (
                      <DropdownMenuItem
                        key={page.id}
                        className="flex items-center justify-between"
                        disabled={isSwitchingPage}
                        onClick={() => handleSwitchFacebookPage(page.id)}
                      >
                        <span className="truncate">{page.name}</span>
                        {page.selected ? (
                          <Badge variant="secondary" className="text-xs">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Activa
                          </Badge>
                        ) : null}
                      </DropdownMenuItem>
                    ))
                  ) : (
                    <DropdownMenuItem className="flex items-center justify-between" disabled>
                      <span>{activeFacebookPageName || data.businessName}</span>
                      <Badge variant="secondary" className="text-xs">
                        Activo
                      </Badge>
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button variant="outline" className="hidden gap-2 md:flex bg-transparent" disabled>
                <span className="text-sm">{data.businessName}</span>
                <ChevronDown className="h-4 w-4 opacity-50" />
              </Button>
            )}

            {mounted ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2">
                    <Avatar className="h-8 w-8">
                      {user?.profileImageUrl && (
                        <AvatarImage src={user.profileImageUrl} alt={userName} />
                      )}
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {userInitials}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden sm:inline">{userName}</span>
                    <ChevronDown className="h-4 w-4 opacity-50" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem asChild>
                    <Link href="/perfil">
                      <User className="mr-2 h-4 w-4" />
                      Mi perfil
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/configuracion">
                      <Settings className="mr-2 h-4 w-4" />
                      Configuración
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                    <LogOut className="mr-2 h-4 w-4" />
                    Cerrar sesión
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button variant="ghost" className="gap-2" disabled>
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden sm:inline">{userName}</span>
                <ChevronDown className="h-4 w-4 opacity-50" />
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={cn(
            "fixed inset-y-0 left-0 top-16 z-40 w-64 border-r bg-card transition-transform lg:sticky lg:translate-x-0",
            sidebarOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <nav className="space-y-1 p-4">
            {navigation.map((item) => {
              const isActive = pathname === item.href
              
              // Check if item requires a specific feature
              if (item.feature && !canAccess(item.feature)) {
                return null; // Hide item if feature not accessible
              }
              
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  )}
                  onClick={() => setSidebarOpen(false)}
                >
                  <item.icon className="h-5 w-5 flex-shrink-0" />
                  <span className="flex-1">{item.name}</span>
                  {item.badge && (
                    <Badge variant="secondary" className="text-xs bg-primary/10 text-primary">
                      {item.badge}
                    </Badge>
                  )}
                </Link>
              )
            })}
            
            {/* Plan indicator */}
            <div className="mt-6 pt-6 border-t">
              <div className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground">
                <Badge variant={planConfig.recommended ? "default" : "secondary"} className="text-xs">
                  {planConfig.name}
                </Badge>
                {planConfig.id !== 'domina' && (
                  <Link href="/billing/upgrade" className="text-primary hover:underline">
                    Upgrade →
                  </Link>
                )}
              </div>
            </div>
          </nav>
        </aside>

        {/* Overlay for mobile */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 top-16 z-30 bg-background/80 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>

      {/* Notification Prompt */}
      <NotificationPrompt />
    </div>
  )
}
