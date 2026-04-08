"use client"

// Force dynamic rendering (requires providers)
export const dynamic = 'force-dynamic';

import { AppLayout } from "@/components/app-layout"
import { AuthGuard } from "@/components/auth-guard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { FileText, Target, CheckCircle2, Settings, Loader2 } from "lucide-react"
import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useOnboarding } from "@/lib/onboarding-context"
import { AIContentGenerator } from "@/components/ai-content-generator"
import { FileUpload } from "@/components/file-upload"
import { MediaGallery } from "@/components/media-gallery"
import { CreatePostDialog } from "@/components/create-post-dialog"
import { useMedia } from "@/hooks/use-media"

export default function PlanPage() {
  const [showEditModal, setShowEditModal] = useState(false)
  const [showCreatePost, setShowCreatePost] = useState(false)
  const [selectedMedia, setSelectedMedia] = useState<{ url: string; name: string; type: string } | null>(null)
  const { media, loading: mediaLoading, addMedia, removeMedia } = useMedia()

  const handleFilesUploaded = async (files: { url: string; name: string; type: string }[]) => {
    for (const file of files) {
      await addMedia(file)
    }
  }

  const handleRemoveMedia = async (index: number) => {
    const mediaItem = media[index]
    if (mediaItem?.id) {
      await removeMedia(mediaItem.id)
    }
  }

  const handleCreatePost = (file: { url: string; name: string; type: string }) => {
    setSelectedMedia(file)
    setShowCreatePost(true)
  }
  const { data, updateBrandRules } = useOnboarding()
  const [tone, setTone] = useState(data.brandRules.tone)
  const [ctaPreference, setCtaPreference] = useState(data.brandRules.ctaPreference)

  const handleSave = () => {
    updateBrandRules({ tone, ctaPreference })
    setShowEditModal(false)
  }

  const getContentPlan = () => {
    const objective =
      data.businessProfile.objective === "mensajes"
        ? "Generar mensajes y consultas"
        : data.businessProfile.objective === "visitas"
          ? "Aumentar visitas al perfil"
          : "Generar ventas directas"

    return [
      {
        type: "Posts informativos",
        count: 3,
        objective: "Educar y generar confianza",
        status: "Programado",
      },
      {
        type: "Posts promocionales",
        count: 2,
        objective: objective,
        status: "Programado",
      },
      {
        type: "Stories",
        count: 2,
        objective: "Mantener presencia activa",
        status: "Programado",
      },
    ]
  }

  const contentPlan = getContentPlan()

  return (
    <AuthGuard>
      <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-balance">Tu plan automático (14 días)</h1>
          <p className="mt-2 text-muted-foreground leading-relaxed">
            Plan personalizado para {data.businessProfile.businessDescription}. El sistema optimiza automáticamente
            según resultados.
          </p>
        </div>

        {/* Upload Materiales */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Sube tus materiales (fotos, videos)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FileUpload 
              onFilesSelected={handleFilesUploaded}
              maxFiles={10}
              acceptedTypes={["image/*", "video/*"]}
            />
            {mediaLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : media.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm font-medium">Materiales subidos ({media.length})</p>
                <MediaGallery 
                  files={media} 
                  onCreatePost={handleCreatePost}
                  editable
                  onRemove={handleRemoveMedia}
                />
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Content Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Distribución de contenido
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {contentPlan.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between rounded-lg border p-4 transition-colors hover:bg-accent/50"
                >
                  <div className="flex flex-1 items-start gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <span className="text-xl font-bold">{item.count}</span>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold">{item.type}</h3>
                      <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                        <Target className="h-3 w-3" />
                        <span>{item.objective}</span>
                      </div>
                    </div>
                  </div>
                  <Badge variant="secondary" className="gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    {item.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Weekly Overview */}
        <Card>
          <CardHeader>
            <CardTitle>Detalles del plan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Frecuencia de publicación</p>
                <p className="text-2xl font-bold">5 posts / semana</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Mejor horario detectado</p>
                <p className="text-2xl font-bold">7:00 - 9:00 PM</p>
              </div>
            </div>

            <div className="rounded-lg bg-muted/50 p-4">
              <p className="text-sm leading-relaxed">
                <strong>Optimización automática activa:</strong> El sistema ajustará horarios y tipos de contenido
                basándose en el engagement de tus seguidores.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* CTA */}
        <div className="flex flex-col gap-3 rounded-lg border-2 border-primary/20 bg-primary/5 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold">¿Todo listo?</h3>
            <p className="text-sm text-muted-foreground">Activa este plan y comienza a publicar automáticamente</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="lg" className="gap-2 bg-transparent" onClick={() => setShowEditModal(true)}>
              <Settings className="h-4 w-4" />
              Editar detalles
            </Button>
            <AIContentGenerator contentType="post" buttonText="Generar contenido" size="lg" />
            <Button size="lg" className="sm:w-auto">
              Activar plan
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar preferencias del plan</DialogTitle>
            <DialogDescription>Personaliza el tono y el tipo de llamado a la acción</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Tono del contenido</Label>
              <Select value={tone} onValueChange={(v) => setTone(v as typeof tone)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cercano">Cercano y amigable</SelectItem>
                  <SelectItem value="profesional">Profesional y formal</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {tone === "cercano"
                  ? "Perfecto para negocios locales y cercanos a la comunidad"
                  : "Ideal para servicios B2B y empresas corporativas"}
              </p>
            </div>

            <div className="space-y-2">
              <Label>Preferencia de CTA (Llamado a la acción)</Label>
              <Select value={ctaPreference} onValueChange={(v) => setCtaPreference(v as typeof ctaPreference)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="whatsapp">Compras Directas (WhatsApp)</SelectItem>
                  <SelectItem value="dm">Mensaje directo (DM)</SelectItem>
                  <SelectItem value="agenda">Agenda tu cita</SelectItem>
                  <SelectItem value="website">Más Visitas al Sitio Web</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {ctaPreference === "whatsapp"
                  ? "Los usuarios comprarán vía WhatsApp"
                  : ctaPreference === "website"
                  ? "Los usuarios visitarán tu sitio web"
                  : ctaPreference === "agenda"
                  ? "Los usuarios agendarán una cita"
                  : "Los usuarios enviarán mensajes directos por Instagram/Facebook"}
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditModal(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave}>Guardar cambios</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CreatePostDialog
        open={showCreatePost}
        onOpenChange={(open) => {
          setShowCreatePost(open)
          if (!open) setSelectedMedia(null)
        }}
        initialMedia={selectedMedia || undefined}
        onSuccess={() => {
          setShowCreatePost(false)
          setSelectedMedia(null)
        }}
      />
      </AppLayout>
    </AuthGuard>
  )
}
