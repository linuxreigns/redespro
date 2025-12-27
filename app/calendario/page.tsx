"use client"

import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Instagram, Facebook, Edit, Pause, CalendarIcon, ImageIcon } from "lucide-react"
import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { useOnboarding } from "@/lib/onboarding-context"

const weekDays = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]

export default function CalendarioPage() {
  const [selectedPost, setSelectedPost] = useState<number | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingCaption, setEditingCaption] = useState("")
  const { data } = useOnboarding()

  const generateCaption = (type: string) => {
    const businessDesc = data.businessProfile.businessDescription
    const cta =
      data.brandRules.ctaPreference === "whatsapp"
        ? "Escríbenos por WhatsApp"
        : data.brandRules.ctaPreference === "dm"
          ? "Envíanos un mensaje"
          : "Agenda tu cita"

    if (type === "informativo") {
      return `5 tips para aprovechar mejor ${businessDesc}. ${cta} para más información.`
    } else if (type === "promocional") {
      return `¡Promoción especial! Descubre nuestras ofertas en ${businessDesc}. ${cta} hoy mismo.`
    } else {
      return `Story: Detrás de cámaras mostrando nuestro trabajo diario. ${cta}`
    }
  }

  const scheduledPosts = [
    {
      day: 0,
      platform: "instagram",
      caption: generateCaption("informativo"),
      status: "programado",
      time: "7:30 PM",
    },
    {
      day: 1,
      platform: "facebook",
      caption: generateCaption("promocional"),
      status: "programado",
      time: "8:00 PM",
    },
    {
      day: 2,
      platform: "instagram",
      caption: generateCaption("story"),
      status: "programado",
      time: "6:00 PM",
    },
    {
      day: 3,
      platform: "facebook",
      caption: `Testimonios de clientes satisfechos con ${data.businessProfile.businessDescription}.`,
      status: "publicado",
      time: "7:45 PM",
    },
    {
      day: 4,
      platform: "instagram",
      caption: generateCaption("informativo"),
      status: "programado",
      time: "8:15 PM",
    },
    {
      day: 5,
      platform: "instagram",
      caption: "Story: Encuesta para nuestros seguidores ¿Qué contenido quieren ver?",
      status: "programado",
      time: "12:00 PM",
    },
    {
      day: 6,
      platform: "facebook",
      caption: `Resumen semanal: Lo mejor de la semana en ${data.businessName}.`,
      status: "programado",
      time: "6:00 PM",
    },
  ]

  const handleEdit = (index: number) => {
    const post = scheduledPosts.find((p) => p.day === index)
    if (post) {
      setEditingCaption(post.caption)
      setShowEditModal(true)
    }
  }

  return (
    <AuthGuard>
      <AppLayout>
      <div className="flex gap-6">
        {/* Main Calendar Area */}
        <div className="flex-1 space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-balance">Calendario</h1>
            <p className="text-muted-foreground">Próximas 7 días de publicaciones programadas</p>
          </div>

          {/* Calendar Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {weekDays.map((day, index) => {
              const post = scheduledPosts.find((p) => p.day === index)
              const isToday = index === 3

              return (
                <Card
                  key={day}
                  className={cn(
                    "cursor-pointer transition-all hover:shadow-md",
                    selectedPost === index && "ring-2 ring-primary",
                  )}
                  onClick={() => setSelectedPost(index)}
                >
                  <CardContent className="p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">{day}</h3>
                        {isToday && (
                          <Badge variant="default" className="mt-1 text-xs">
                            Hoy
                          </Badge>
                        )}
                      </div>
                      {post && (
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                          {post.platform === "instagram" ? (
                            <Instagram className="h-4 w-4 text-primary" />
                          ) : (
                            <Facebook className="h-4 w-4 text-primary" />
                          )}
                        </div>
                      )}
                    </div>

                    {post ? (
                      <div className="space-y-3">
                        <div className="rounded-md bg-muted/50 p-3">
                          <p className="line-clamp-2 text-sm leading-relaxed">{post.caption}</p>
                        </div>

                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>{post.time}</span>
                          <Badge variant={post.status === "publicado" ? "default" : "secondary"} className="text-xs">
                            {post.status === "publicado" ? "Publicado" : "Programado"}
                          </Badge>
                        </div>

                        {post.status === "programado" && (
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 gap-1 bg-transparent"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleEdit(index)
                              }}
                            >
                              <Edit className="h-3 w-3" />
                              Editar
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-1 bg-transparent"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Pause className="h-3 w-3" />
                              Pausar
                            </Button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex h-32 items-center justify-center rounded-md border-2 border-dashed">
                        <p className="text-xs text-muted-foreground">Sin publicaciones</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" className="gap-2 bg-transparent">
              <CalendarIcon className="h-4 w-4" />
              Reprogramar todo
            </Button>
            <Button variant="outline">Ver mes completo</Button>
          </div>
        </div>

        {selectedPost !== null && scheduledPosts.find((p) => p.day === selectedPost) && (
          <Card className="sticky top-20 hidden h-fit w-80 lg:block">
            <CardContent className="p-6">
              <h3 className="mb-4 font-semibold">Vista rápida</h3>
              {(() => {
                const post = scheduledPosts.find((p) => p.day === selectedPost)
                if (!post) return null

                return (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      {post.platform === "instagram" ? (
                        <Instagram className="h-5 w-5 text-pink-500" />
                      ) : (
                        <Facebook className="h-5 w-5 text-blue-600" />
                      )}
                      <span className="text-sm font-medium capitalize">{post.platform}</span>
                      <Badge variant="secondary" className="text-xs">
                        {post.status === "publicado" ? "Publicado" : "Programado"}
                      </Badge>
                    </div>

                    <div className="aspect-square overflow-hidden rounded-lg bg-muted/50">
                      <div className="flex h-full items-center justify-center">
                        <ImageIcon className="h-12 w-12 text-muted-foreground" />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Texto del post</Label>
                      <p className="text-sm leading-relaxed">{post.caption}</p>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Programado para</Label>
                      <p className="text-sm font-medium">
                        {weekDays[post.day]} a las {post.time}
                      </p>
                    </div>

                    {post.status === "programado" && (
                      <div className="space-y-2 pt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full gap-2 bg-transparent"
                          onClick={() => handleEdit(selectedPost)}
                        >
                          <Edit className="h-3 w-3" />
                          Editar texto
                        </Button>
                        <Button variant="outline" size="sm" className="w-full gap-2 bg-transparent">
                          <Pause className="h-3 w-3" />
                          Pausar publicación
                        </Button>
                        <Button variant="outline" size="sm" className="w-full gap-2 bg-transparent">
                          <CalendarIcon className="h-3 w-3" />
                          Reprogramar
                        </Button>
                      </div>
                    )}
                  </div>
                )
              })()}
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar texto del post</DialogTitle>
            <DialogDescription>Modifica el contenido antes de publicar</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Texto del post</Label>
              <Textarea
                value={editingCaption}
                onChange={(e) => setEditingCaption(e.target.value)}
                rows={6}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">{editingCaption.length} caracteres</p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditModal(false)}>
              Cancelar
            </Button>
            <Button onClick={() => setShowEditModal(false)}>Guardar cambios</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </AppLayout>
    </AuthGuard>
  )
}

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ")
}
