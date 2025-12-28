"use client"

import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Instagram, Facebook, Edit, Trash2, Send, Clock, Plus, Loader2, AlertCircle, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react"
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

  return (
    <AuthGuard>
      <AppLayout>
        <div className="space-y-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-balance">Calendario</h1>
              <p className="text-muted-foreground">Gestiona y programa tus publicaciones</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isLoading}>
                <RefreshCw className={cn("h-4 w-4 mr-2", isLoading && "animate-spin")} />
                Actualizar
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

              {/* Weekly Calendar Grid */}
              <div className="grid grid-cols-7 gap-2">
                {weekDates.map((date, index) => {
                  const dayPosts = getPostsForDay(date)
                  const isToday = isSameDay(date, new Date())

                  return (
                    <Card 
                      key={index} 
                      className={cn(
                        "min-h-[180px] cursor-pointer transition-colors hover:bg-muted/50",
                        isToday && "ring-2 ring-primary"
                      )}
                      onClick={() => setSelectedDay(date)}
                    >
                      <CardHeader className="p-2 pb-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-muted-foreground">{weekDays[index]}</span>
                          <span className={cn(
                            "text-sm font-bold",
                            isToday && "text-primary"
                          )}>
                            {format(date, "d")}
                          </span>
                        </div>
                      </CardHeader>
                      <CardContent className="p-2 pt-0 space-y-1">
                        {dayPosts.length === 0 && (
                          <p className="text-xs text-muted-foreground text-center py-4">Sin posts</p>
                        )}
                        {dayPosts.slice(0, 3).map((post) => (
                          <div 
                            key={post.id} 
                            className="p-1.5 rounded bg-muted/50 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between">
                              {getPlatformIcon(post.platform)}
                              {getStatusBadge(post.status)}
                            </div>
                            <p className="line-clamp-2 text-[10px]">{post.content}</p>
                          </div>
                        ))}
                        {dayPosts.length > 3 && (
                          <p className="text-[10px] text-muted-foreground text-center">
                            +{dayPosts.length - 3} más
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  )
                })}
              </div>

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
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>
                  {selectedDay && format(selectedDay, "EEEE d 'de' MMMM", { locale: es })}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-3 py-4 max-h-[60vh] overflow-y-auto">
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
                    <div className="flex gap-2 pt-2">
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
              <DialogFooter>
                <CreatePostDialog 
                  trigger={<Button><Plus className="h-4 w-4 mr-2" />Nuevo post</Button>}
                  onSuccess={() => { refetch(); setSelectedDay(null) }}
                />
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Edit Dialog */}
          <Dialog open={!!editingPost} onOpenChange={(open) => !open && setEditingPost(null)}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Editar publicación</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Contenido</Label>
                  <Textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    rows={5}
                    maxLength={2200}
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
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setEditingPost(null)}>
                  Cancelar
                </Button>
                <Button onClick={handleSaveEdit} disabled={isSubmitting}>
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
        </div>
      </AppLayout>
    </AuthGuard>
  )
}
