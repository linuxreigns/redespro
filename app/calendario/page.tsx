"use client"

// Force dynamic rendering (requires providers)
export const dynamic = 'force-dynamic';

import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Instagram, Facebook, Edit, Trash2, Send, Plus, Loader2, AlertCircle, RefreshCw, ChevronLeft, ChevronRight, Sparkles } from "lucide-react"
import { useState, useMemo } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { usePosts, Post } from "@/hooks/use-posts"
import { CreatePostDialog } from "@/components/create-post-dialog"
import { ContentIdeaGenerator } from "@/components/content-idea-generator"
import { cn } from "@/lib/utils"
import { format, startOfWeek, addDays, isSameDay, addWeeks, subWeeks, parseISO } from "date-fns"
import { es } from "date-fns/locale"

const weekDays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"]

const getStatusBadge = (status: Post["status"]) => {
  switch (status) {
    case "draft":
      return <Badge variant="secondary" className="text-[10px]">Borrador</Badge>
    case "scheduled":
      return <Badge className="bg-blue-500 text-[10px]">Programado</Badge>
    case "publishing":
      return <Badge className="bg-yellow-500 text-[10px]">Publicando</Badge>
    case "published":
      return <Badge className="bg-green-500 text-[10px]">Publicado</Badge>
    case "failed":
      return <Badge variant="destructive" className="text-[10px]">Error</Badge>
    default:
      return null
  }
}

const getPlatformIcon = (platform: Post["platform"]) => {
  switch (platform) {
    case "instagram":
      return <Instagram className="h-3 w-3 text-pink-500" />
    case "facebook":
      return <Facebook className="h-3 w-3 text-blue-500" />
    case "both":
      return (
        <div className="flex gap-0.5">
          <Instagram className="h-3 w-3 text-pink-500" />
          <Facebook className="h-3 w-3 text-blue-500" />
        </div>
      )
  }
}

const parsePostDate = (dateStr: string | null): Date | null => {
  if (!dateStr) return null
  try {
    return parseISO(dateStr)
  } catch {
    return null
  }
}

export default function CalendarioPage() {
  const { posts, isLoading, refetch, updatePost, deletePost, publishPost } = usePosts()
  const { toast } = useToast()

  const [currentWeek, setCurrentWeek] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }))
  const [editingPost, setEditingPost] = useState<Post | null>(null)
  const [editContent, setEditContent] = useState("")
  const [editScheduledAt, setEditScheduledAt] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [selectedDay, setSelectedDay] = useState<Date | null>(null)

  const weekDates = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => addDays(currentWeek, i))
  }, [currentWeek])

  const getPostsForDay = (date: Date) => {
    return posts.filter((post) => {
      const postDate = parsePostDate(post.scheduledAt) || parsePostDate(post.publishedAt) || parsePostDate(post.createdAt)
      return postDate && isSameDay(postDate, date)
    })
  }

  const openEdit = (post: Post) => {
    setEditingPost(post)
    setEditContent(post.content)
    const scheduled = parsePostDate(post.scheduledAt)
    setEditScheduledAt(scheduled ? format(scheduled, "yyyy-MM-dd'T'HH:mm") : "")
    setSelectedDay(null)
  }

  const handleSaveEdit = async () => {
    if (!editingPost) return

    setIsSubmitting(true)
    try {
      await updatePost(editingPost.id, {
        content: editContent,
        scheduledAt: editScheduledAt || null,
        status: editScheduledAt ? "scheduled" : "draft",
      })
      toast({ title: "Guardado", description: "Post actualizado correctamente" })
      setEditingPost(null)
      refetch()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al guardar",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (postId: string) => {
    try {
      await deletePost(postId)
      toast({ title: "Eliminado", description: "Post eliminado correctamente" })
      setDeleteConfirmId(null)
      setSelectedDay(null)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al eliminar",
        variant: "destructive",
      })
    }
  }

  const handlePublish = async (postId: string) => {
    try {
      const result = await publishPost(postId)
      const success = result.instagram?.success || result.facebook?.success

      if (success) {
        toast({ title: "Publicado", description: "Tu contenido se ha publicado exitosamente" })
        if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
          new Notification("Redes Pro", { body: "Tu publicación se ha publicado exitosamente", icon: "/icon-192.png" })
        }
      } else {
        const errorMsg = result.instagram?.error || result.facebook?.error || "Error desconocido"
        toast({ title: "Error al publicar", description: errorMsg, variant: "destructive" })
      }
      refetch()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al publicar",
        variant: "destructive",
      })
    }
  }

  const draftPosts = posts.filter((p) => p.status === "draft")
  const failedPosts = posts.filter((p) => p.status === "failed")
  const selectedDayPosts = selectedDay ? getPostsForDay(selectedDay) : []
  const [showIdeaGenerator, setShowIdeaGenerator] = useState(false)

  return (
    <AuthGuard>
      <AppLayout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-balance">Calendario</h1>
              <p className="text-sm sm:text-base text-muted-foreground">Gestiona y programa tus publicaciones</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isLoading}>
                <RefreshCw className={cn("h-4 w-4 sm:mr-2", isLoading && "animate-spin")} />
                <span className="hidden sm:inline">Actualizar</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowIdeaGenerator(true)}
              >
                <Sparkles className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Generar con IA</span>
              </Button>
              <CreatePostDialog onSuccess={refetch} />
            </div>
          </div>

          {isLoading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">Cargando posts...</span>
            </div>
          )}

          {!isLoading && (
            <>
              {/* Week Navigation */}
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <Button variant="outline" size="sm" onClick={() => setCurrentWeek(subWeeks(currentWeek, 1))}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <div className="text-center">
                      <p className="font-medium">
                        {format(weekDates[0], "d MMM", { locale: es })} - {format(weekDates[6], "d MMM yyyy", { locale: es })}
                      </p>
                      <Button 
                        variant="link" 
                        size="sm" 
                        className="h-auto p-0 text-xs"
                        onClick={() => setCurrentWeek(startOfWeek(new Date(), { weekStartsOn: 1 }))}
                      >
                        Ir a esta semana
                      </Button>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setCurrentWeek(addWeeks(currentWeek, 1))}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Weekly Calendar Grid - Mobile: horizontal scroll, Desktop: grid */}
              <div className="flex gap-3 overflow-x-auto pb-4 snap-x snap-mandatory md:grid md:grid-cols-7 md:gap-2 md:overflow-x-visible md:pb-0">
                {weekDates.map((date, index) => {
                  const dayPosts = getPostsForDay(date)
                  const isToday = isSameDay(date, new Date())

                  return (
                    <Card 
                      key={index} 
                      className={cn(
                        "min-w-[124px] flex-shrink-0 snap-center cursor-pointer transition-colors hover:bg-muted/50",
                        "md:min-w-0 md:min-h-[180px]",
                        isToday && "ring-2 ring-primary"
                      )}
                      onClick={() => setSelectedDay(date)}
                    >
                      <CardHeader className="p-2.5 pb-1.5 md:p-2 md:pb-1">
                        <div className="flex flex-col items-center gap-0.5 text-center">
                          <span className="text-sm font-semibold text-muted-foreground md:text-xs md:font-medium">
                            {weekDays[index]}
                          </span>
                          <span className={cn(
                            "text-lg font-bold leading-none md:text-sm",
                            isToday && "text-primary"
                          )}>
                            {format(date, "d")}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground md:hidden">
                          {format(date, "MMM", { locale: es })}
                        </p>
                      </CardHeader>
                      <CardContent className="p-2.5 pt-0 space-y-1.5 md:p-2 md:pt-0 md:space-y-1">
                        {dayPosts.length === 0 && (
                          <p className="text-xs text-muted-foreground text-center py-3 md:py-4">Sin posts</p>
                        )}
                        {dayPosts.slice(0, 3).map((post) => (
                          <div 
                            key={post.id} 
                            className="p-2 rounded bg-muted/50 text-xs space-y-1 md:p-1.5"
                          >
                            <div className="flex items-center justify-between">
                              {getPlatformIcon(post.platform)}
                              {getStatusBadge(post.status)}
                            </div>
                            <p className="line-clamp-2 text-[11px] md:text-[10px]">{post.content}</p>
                          </div>
                        ))}
                        {dayPosts.length > 3 && (
                          <p className="text-[11px] text-muted-foreground text-center md:text-[10px]">
                            +{dayPosts.length - 3} más
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
              
              {/* Mobile scroll hint */}
              <p className="text-xs text-muted-foreground text-center md:hidden">
                ← Desliza para ver más días →
              </p>

              {/* Draft and Failed Posts */}
              <div className="grid gap-4 md:grid-cols-2">
                {draftPosts.length > 0 && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Edit className="h-4 w-4" />
                        Borradores ({draftPosts.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {draftPosts.slice(0, 3).map((post) => (
                        <div key={post.id} className="flex items-center justify-between p-2 rounded border">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            {getPlatformIcon(post.platform)}
                            <p className="text-sm truncate">{post.content}</p>
                          </div>
                          <div className="flex gap-1">
                            <Button size="sm" variant="ghost" onClick={() => openEdit(post)}>
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => handlePublish(post.id)}>
                              <Send className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {failedPosts.length > 0 && (
                  <Card className="border-destructive">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base flex items-center gap-2 text-destructive">
                        <AlertCircle className="h-4 w-4" />
                        Con errores ({failedPosts.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {failedPosts.slice(0, 3).map((post) => (
                        <div key={post.id} className="p-2 rounded border border-destructive space-y-1">
                          <div className="flex items-center justify-between">
                            {getPlatformIcon(post.platform)}
                            <Button size="sm" variant="outline" onClick={() => handlePublish(post.id)}>
                              Reintentar
                            </Button>
                          </div>
                          <p className="text-xs text-destructive">{post.errorMessage}</p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </div>
            </>
          )}

          {/* Day Detail Dialog */}
          <Dialog open={!!selectedDay} onOpenChange={(open) => !open && setSelectedDay(null)}>
            <DialogContent className="max-w-[95vw] sm:max-w-lg">
              <DialogHeader>
                <DialogTitle className="text-lg sm:text-xl">
                  {selectedDay && format(selectedDay, "EEEE d 'de' MMMM", { locale: es })}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-3 py-4 max-h-[50vh] sm:max-h-[60vh] overflow-y-auto">
                {selectedDayPosts.length === 0 && (
                  <p className="text-center text-muted-foreground py-8">No hay publicaciones para este día</p>
                )}
                {selectedDayPosts.map((post) => (
                  <div key={post.id} className="border rounded-lg p-3 space-y-2">
                    <div className="flex items-start justify-between">
                      {getPlatformIcon(post.platform)}
                      {getStatusBadge(post.status)}
                    </div>
                    <p className="text-sm">{post.content}</p>
                    {post.scheduledAt && (
                      <p className="text-xs text-muted-foreground">
                        Hora: {format(parseISO(post.scheduledAt), "HH:mm")}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 pt-2">
                      <Button size="sm" variant="outline" onClick={() => openEdit(post)}>
                        <Edit className="h-3 w-3 mr-1" />
                        Editar
                      </Button>
                      {post.status !== "published" && (
                        <Button size="sm" onClick={() => handlePublish(post.id)}>
                          <Send className="h-3 w-3 mr-1" />
                          Publicar
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => setDeleteConfirmId(post.id)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              <DialogFooter className="flex-col sm:flex-row gap-2">
                <CreatePostDialog 
                  trigger={<Button className="w-full sm:w-auto"><Plus className="h-4 w-4 mr-2" />Nuevo post</Button>}
                  onSuccess={() => { refetch(); setSelectedDay(null) }}
                />
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Edit Dialog */}
          <Dialog open={!!editingPost} onOpenChange={(open) => !open && setEditingPost(null)}>
            <DialogContent className="max-w-[95vw] sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Editar publicación</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Contenido</Label>
                  <Textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    rows={4}
                    maxLength={2200}
                    className="text-base"
                  />
                  <p className="text-xs text-muted-foreground text-right">
                    {editContent.length}/2200 caracteres
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Programar para (opcional)</Label>
                  <Input
                    type="datetime-local"
                    value={editScheduledAt}
                    onChange={(e) => setEditScheduledAt(e.target.value)}
                    min={new Date().toISOString().slice(0, 16)}
                    className="text-base"
                  />
                </div>
              </div>
              <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
                <Button variant="outline" onClick={() => setEditingPost(null)} className="w-full sm:w-auto">
                  Cancelar
                </Button>
                <Button onClick={handleSaveEdit} disabled={isSubmitting} className="w-full sm:w-auto">
                  {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Guardar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Delete Confirmation */}
          <AlertDialog open={!!deleteConfirmId} onOpenChange={(open) => !open && setDeleteConfirmId(null)}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>¿Eliminar publicación?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta acción no se puede deshacer.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground"
                  onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)}
                >
                  Eliminar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {/* Idea Generator Dialog */}
          <Dialog open={showIdeaGenerator} onOpenChange={setShowIdeaGenerator}>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-purple-600" />
                  Generador de Ideas con IA
                </DialogTitle>
              </DialogHeader>
              <ContentIdeaGenerator
                weekStart={weekDates[0]}
                onIdeaSelected={(idea, _date) => {
                  setShowIdeaGenerator(false);
                  // Aquí se podría abrir el CreatePostDialog con los datos prellenados
                  toast({
                    title: "Idea lista",
                    description: `Idea de ${idea.contentType} lista para programar`,
                  });
                }}
              />
            </DialogContent>
          </Dialog>
        </div>
      </AppLayout>
    </AuthGuard>
  )
}
