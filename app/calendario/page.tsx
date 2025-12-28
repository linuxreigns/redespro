"use client"

import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Instagram, Facebook, Edit, Trash2, Send, Clock, Plus, Loader2, AlertCircle, RefreshCw } from "lucide-react"
import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import Link from "next/link"

const getStatusBadge = (status: Post["status"]) => {
  switch (status) {
    case "draft":
      return <Badge variant="secondary">Borrador</Badge>
    case "scheduled":
      return <Badge className="bg-blue-500">Programado</Badge>
    case "publishing":
      return <Badge className="bg-yellow-500">Publicando...</Badge>
    case "published":
      return <Badge className="bg-green-500">Publicado</Badge>
    case "failed":
      return <Badge variant="destructive">Error</Badge>
    default:
      return null
  }
}

const getPlatformIcon = (platform: Post["platform"]) => {
  switch (platform) {
    case "instagram":
      return <Instagram className="h-4 w-4 text-pink-500" />
    case "facebook":
      return <Facebook className="h-4 w-4 text-blue-500" />
    case "both":
      return (
        <div className="flex gap-1">
          <Instagram className="h-4 w-4 text-pink-500" />
          <Facebook className="h-4 w-4 text-blue-500" />
        </div>
      )
  }
}

export default function CalendarioPage() {
  const { posts, isLoading, error, refetch, updatePost, deletePost, publishPost } = usePosts()
  const { toast } = useToast()

  const [editingPost, setEditingPost] = useState<Post | null>(null)
  const [editContent, setEditContent] = useState("")
  const [editScheduledAt, setEditScheduledAt] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)

  const handleEdit = (post: Post) => {
    setEditingPost(post)
    setEditContent(post.content)
    setEditScheduledAt(post.scheduledAt ? new Date(post.scheduledAt).toISOString().slice(0, 16) : "")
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
      } else {
        const errorMsg = result.instagram?.error || result.facebook?.error || "Error desconocido"
        toast({ title: "Error al publicar", description: errorMsg, variant: "destructive" })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al publicar",
        variant: "destructive",
      })
    }
  }

  const groupedPosts = {
    draft: posts.filter((p) => p.status === "draft"),
    scheduled: posts.filter((p) => p.status === "scheduled"),
    published: posts.filter((p) => p.status === "published"),
    failed: posts.filter((p) => p.status === "failed"),
  }

  return (
    <AuthGuard>
      <AppLayout>
        <div className="space-y-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-balance">Calendario de publicaciones</h1>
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

          {!isLoading && posts.length === 0 && (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Clock className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No tienes publicaciones</h3>
                <p className="text-muted-foreground text-center mb-4">
                  Crea tu primera publicación para comenzar a gestionar tu contenido
                </p>
                <CreatePostDialog
                  trigger={
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Crear primera publicación
                    </Button>
                  }
                  onSuccess={refetch}
                />
              </CardContent>
            </Card>
          )}

          {!isLoading && posts.length > 0 && (
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Drafts */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Edit className="h-5 w-5" />
                    Borradores ({groupedPosts.draft.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {groupedPosts.draft.length === 0 && (
                    <p className="text-muted-foreground text-sm">No hay borradores</p>
                  )}
                  {groupedPosts.draft.map((post) => (
                    <div key={post.id} className="border rounded-lg p-3 space-y-2">
                      <div className="flex items-start justify-between">
                        {getPlatformIcon(post.platform)}
                        {getStatusBadge(post.status)}
                      </div>
                      <p className="text-sm line-clamp-2">{post.content}</p>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleEdit(post)}>
                          <Edit className="h-3 w-3 mr-1" />
                          Editar
                        </Button>
                        <Button size="sm" onClick={() => handlePublish(post.id)}>
                          <Send className="h-3 w-3 mr-1" />
                          Publicar
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setDeleteConfirmId(post.id)}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Scheduled */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Programados ({groupedPosts.scheduled.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {groupedPosts.scheduled.length === 0 && (
                    <p className="text-muted-foreground text-sm">No hay posts programados</p>
                  )}
                  {groupedPosts.scheduled.map((post) => (
                    <div key={post.id} className="border rounded-lg p-3 space-y-2">
                      <div className="flex items-start justify-between">
                        {getPlatformIcon(post.platform)}
                        {getStatusBadge(post.status)}
                      </div>
                      <p className="text-sm line-clamp-2">{post.content}</p>
                      {post.scheduledAt && (
                        <p className="text-xs text-muted-foreground">
                          Programado: {new Date(post.scheduledAt).toLocaleString()}
                        </p>
                      )}
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleEdit(post)}>
                          <Edit className="h-3 w-3 mr-1" />
                          Editar
                        </Button>
                        <Button size="sm" onClick={() => handlePublish(post.id)}>
                          <Send className="h-3 w-3 mr-1" />
                          Publicar ahora
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Published */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-green-600">
                    <Send className="h-5 w-5" />
                    Publicados ({groupedPosts.published.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {groupedPosts.published.length === 0 && (
                    <p className="text-muted-foreground text-sm">No hay posts publicados</p>
                  )}
                  {groupedPosts.published.map((post) => (
                    <div key={post.id} className="border rounded-lg p-3 space-y-2 bg-green-50 dark:bg-green-950">
                      <div className="flex items-start justify-between">
                        {getPlatformIcon(post.platform)}
                        {getStatusBadge(post.status)}
                      </div>
                      <p className="text-sm line-clamp-2">{post.content}</p>
                      {post.publishedAt && (
                        <p className="text-xs text-muted-foreground">
                          Publicado: {new Date(post.publishedAt).toLocaleString()}
                        </p>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Failed */}
              {groupedPosts.failed.length > 0 && (
                <Card className="border-destructive">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-destructive">
                      <AlertCircle className="h-5 w-5" />
                      Con errores ({groupedPosts.failed.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {groupedPosts.failed.map((post) => (
                      <div key={post.id} className="border border-destructive rounded-lg p-3 space-y-2">
                        <div className="flex items-start justify-between">
                          {getPlatformIcon(post.platform)}
                          {getStatusBadge(post.status)}
                        </div>
                        <p className="text-sm line-clamp-2">{post.content}</p>
                        {post.errorMessage && (
                          <p className="text-xs text-destructive">{post.errorMessage}</p>
                        )}
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => handleEdit(post)}>
                            Editar
                          </Button>
                          <Button size="sm" onClick={() => handlePublish(post.id)}>
                            Reintentar
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setDeleteConfirmId(post.id)}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          )}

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
                  Esta acción no se puede deshacer. El post será eliminado permanentemente.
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
