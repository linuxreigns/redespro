"use client"

import { type ReactNode, useState } from "react"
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
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { useOnboarding } from "@/lib/onboarding-context"
import { useAuth } from "@/hooks/use-auth"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import Image from "next/image"
import { NotificationPrompt } from "@/components/notification-prompt"

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Plan de Marketing", href: "/plan", icon: FileText },
  { name: "Calendario", href: "/calendario", icon: Calendar },
  { name: "Recomendaciones IA", href: "/recomendaciones", icon: Sparkles },
  { name: "Reportes", href: "/reportes", icon: BarChart3 },
  { name: "Conectar Redes", href: "/conectar-redes", icon: LinkIcon },
  { name: "Plan y Facturación", href: "/facturacion", icon: CreditCard },
]

export function AppLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [demoMode, setDemoMode] = useState(true)
  const { data } = useOnboarding()
  const { user, logout } = useAuth()

  const userName = user?.firstName 
    ? `${user.firstName}${user.lastName ? ` ${user.lastName}` : ""}`
    : user?.email || "Usuario"
  
  const userInitials = user?.firstName 
    ? user.firstName.charAt(0).toUpperCase()
    : user?.email?.charAt(0).toUpperCase() || "U"

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Top Bar */}
      <header className="sticky top-0 z-50 border-b bg-card">
        <div className="flex h-16 items-center gap-4 px-4 lg:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSidebarOpen(!sidebarOpen)}>
            <Menu className="h-5 w-5" />
          </Button>

          <div className="flex items-center gap-3">
            <Image src="/logo-redes-pro.png" alt="Redes Pro" width={32} height={32} className="h-8 w-8" />
            <div className="flex flex-col">
              <span className="text-base font-bold leading-tight">Redes Pro</span>
              <span className="hidden text-xs text-muted-foreground sm:inline">Instagram + Facebook (Panamá)</span>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="hidden gap-2 md:flex bg-transparent">
                  <span className="text-sm">{data.businessName}</span>
                  <ChevronDown className="h-4 w-4 opacity-50" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem className="flex items-center justify-between">
                  <span>{data.businessName}</span>
                  <Badge variant="secondary" className="text-xs">
                    Activo
                  </Badge>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <div className="flex items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2">
              <Switch id="demo-mode" checked={demoMode} onCheckedChange={setDemoMode} />
              <Label htmlFor="demo-mode" className="cursor-pointer text-sm font-medium">
                {demoMode ? "Modo Demo" : "Modo Real"}
              </Label>
              {!demoMode && (
                <Badge variant="outline" className="text-xs">
                  Próximamente
                </Badge>
              )}
            </div>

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
                <DropdownMenuItem>Mi perfil</DropdownMenuItem>
                <DropdownMenuItem>Configuración</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  Cerrar sesión
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
                  <item.icon className="h-5 w-5" />
                  {item.name}
                </Link>
              )
            })}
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
