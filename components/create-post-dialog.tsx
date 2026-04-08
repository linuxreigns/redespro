"use client"

import { useState, useRef, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { usePosts } from "@/hooks/use-posts"
import { useAIContent } from "@/hooks/use-ai-content"
import { getCsrfToken } from "@/hooks/use-csrf"
import { useOnboarding } from "@/lib/onboarding-context"
import { Plus, Instagram, Facebook, Send, Clock, Loader2, Upload, X, Sparkles, Wand2 } from "lucide-react"

interface UploadedMedia {
  url: string
  name: string
  preview: string
}

interface PreviewState {
  url: string
  name: string
}

interface ActiveProfileContextResponse {
  activeProfile?: {
    platform: "facebook" | "instagram"
    pageId: string
    pageName: string
  }
  context?: {
    businessType?: string
    businessDescription?: string
    targetAudience?: string
    goals?: string[]
    brandTone?: string
    ctaPreference?: string
    productsServices?: string
    differentiators?: string
    keywords?: string
    extraInstructions?: string
  }
}

interface CreatePostDialogProps {
  trigger?: React.ReactNode
  onSuccess?: () => void
  initialMedia?: { url: string; name: string; type: string }
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function CreatePostDialog({ trigger, onSuccess, initialMedia, open: controlledOpen, onOpenChange }: CreatePostDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setOpen = onOpenChange || setInternalOpen
  const [platform, setPlatform] = useState<"instagram" | "facebook" | "both">("both")
  const [content, setContent] = useState("")
  const [scheduledAt, setScheduledAt] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [publishNow, setPublishNow] = useState(false)
  const [media, setMedia] = useState<UploadedMedia[]>([])
  const [uploading, setUploading] = useState(false)
  const [generatingImage, setGeneratingImage] = useState(false)
  const [previewImage, setPreviewImage] = useState<PreviewState | null>(null)
  const [activeProfileContext, setActiveProfileContext] = useState<ActiveProfileContextResponse | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { toast } = useToast()
  const { createPost, publishPost } = usePosts()
  const { content: aiContent, loading: aiLoading, generateContent } = useAIContent()
  const { data: onboardingData } = useOnboarding()

  const MAX_MEDIA = 10

  const loadActiveProfileContext = async () => {
    try {
      const res = await fetch(`/api/profile-context/active?_ts=${Date.now()}`, {
        credentials: "include",
        cache: "no-store",
      })

      if (!res.ok) {
        setActiveProfileContext(null)
        return
      }

      const data = (await res.json()) as ActiveProfileContextResponse
      setActiveProfileContext(data)
    } catch {
      setActiveProfileContext(null)
    }
  }

  const resolveBusinessContext = () => {
    const ctx = activeProfileContext?.context
    const profileName = activeProfileContext?.activeProfile?.pageName
    const onboardingProfile = onboardingData?.businessProfile

    const businessType =
      ctx?.businessType?.trim() ||
      onboardingProfile?.businessType ||
      "general"

    const businessDescription =
      ctx?.businessDescription?.trim() ||
      (profileName ? `Negocio asociado a la página ${profileName}.` : "") ||
      onboardingProfile?.businessDescription ||
      "Negocio local enfocado en crecimiento en redes sociales."

    const objective =
      (Array.isArray(ctx?.goals) && ctx?.goals.length > 0 ? ctx?.goals[0] : "") ||
      onboardingProfile?.objective ||
      "generar más interacción"

    const tone =
      ctx?.brandTone?.trim() ||
      onboardingData?.brandRules?.tone ||
      "profesional"

    const city = onboardingProfile?.city

    return { businessType, businessDescription, objective, tone, city }
  }

  const handleGenerateAI = async () => {
    try {
      const businessContext = resolveBusinessContext()
      await generateContent({
        businessType: businessContext.businessType,
        businessDescription: businessContext.businessDescription,
        objective: businessContext.objective,
        tone: businessContext.tone,
        contentType: "caption",
        includeHashtags: true,
        includeEmojis: true,
        fileNames: media.length > 0 ? media.map(m => m.name) : undefined,
        city: businessContext.city,
      })
    } catch (err) {
      toast({
        title: "Error",
        description: "No pudimos generar el contenido. Intenta de nuevo.",
        variant: "destructive",
      })
    }
  }

  const handleGenerateImage = async () => {
    console.log("[AI Image Frontend] Button clicked, media count:", media.length)
    if (media.length >= MAX_MEDIA) {
      toast({ title: "Límite alcanzado", description: `Máximo ${MAX_MEDIA} archivos`, variant: "destructive" })
      return
    }

    const businessContext = resolveBusinessContext()
    console.log("[AI Image Frontend] Active context for image generation:", businessContext)
    if (!businessContext.businessType || !businessContext.businessDescription) {
      console.log("[AI Image Frontend] Missing onboarding data")
      toast({ 
        title: "Información faltante", 
        description: "Completa el contexto del perfil activo para generar imágenes", 
        variant: "destructive" 
      })
      return
    }

    setGeneratingImage(true)
    try {
      let csrfToken = getCsrfToken()
      console.log("[AI Image Frontend] CSRF token from cache:", csrfToken ? "exists" : "missing")
      if (!csrfToken) {
        const tokenResponse = await fetch("/api/csrf-token", { credentials: "include" })
        if (tokenResponse.ok) {
          const tokenData = await tokenResponse.json()
          csrfToken = tokenData.csrfToken
          console.log("[AI Image Frontend] Got fresh CSRF token")
        }
      }

      console.log("[AI Image Frontend] Calling /api/ai/generate-image...")
      const response = await fetch("/api/ai/generate-image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(csrfToken && { "X-CSRF-Token": csrfToken }),
        },
        credentials: "include",
        body: JSON.stringify({
          businessType: businessContext.businessType,
          businessDescription: businessContext.businessDescription,
          postContent: content || undefined,
          style: "professional",
          objective: businessContext.objective,
          brandTone: businessContext.tone,
          colorVibe: "premium",
          mood: "confiable",
          allowTextOverlay: false,
          includeLogo: false,
          logoText: activeProfileContext?.activeProfile?.pageName || undefined,
          size: "1024x1792",
        }),
      })

      console.log("[AI Image Frontend] Response status:", response.status)
      if (!response.ok) {
        const data = await response.json()
        console.log("[AI Image Frontend] Error response:", data)
        throw new Error(data.error || "Error al generar imagen")
      }

      const data = await response.json()
      console.log("[AI Image Frontend] Success! Image URL:", data.image?.url, "Preview:", data.image?.previewUrl)
      setMedia(prev => [...prev, {
        url: data.image.url,
        name: `ai-generated-${Date.now()}.png`,
        preview: data.image.previewUrl || data.image.url,
      }])

      toast({ title: "Imagen generada", description: "La imagen fue creada con IA exitosamente" })
    } catch (err: any) {
      console.error("[AI Image Frontend] Error:", err)
      toast({
        title: "Error",
        description: err.message || "No pudimos generar la imagen. Intenta de nuevo.",
        variant: "destructive",
      })
    } finally {
      setGeneratingImage(false)
    }
  }

  useEffect(() => {
    if (aiContent) {
      setContent(aiContent)
    }
  }, [aiContent])

  useEffect(() => {
    if (open && initialMedia) {
      setMedia([{
        url: initialMedia.url,
        name: initialMedia.name,
        preview: initialMedia.url
      }])
    }
  }, [open, initialMedia])

  useEffect(() => {
    if (!open) return
    void loadActiveProfileContext()
  }, [open])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    if (media.length + files.length > MAX_MEDIA) {
      toast({ title: "Límite alcanzado", description: `Máximo ${MAX_MEDIA} archivos`, variant: "destructive" })
      return
    }

    setUploading(true)
    try {
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/")) {
          toast({ title: "Solo imágenes", description: "Instagram solo permite imágenes", variant: "destructive" })
          continue
        }

        const preview = URL.createObjectURL(file)

        const formData = new FormData()
        formData.append("file", file)

        let csrfToken = getCsrfToken()
        if (!csrfToken) {
          try {
            const tokenResponse = await fetch("/api/csrf-token", { credentials: "include" })
            if (tokenResponse.ok) {
              const tokenData = await tokenResponse.json()
              csrfToken = tokenData.csrfToken
            }
          } catch (e) {
            console.error("Error fetching CSRF token:", e)
          }
        }

        const headers: Record<string, string> = {}
        if (csrfToken) {
          headers["X-CSRF-Token"] = csrfToken
        }

        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
          headers,
          credentials: "include",
        })

        if (!response.ok) {
          throw new Error("Error al subir archivo")
        }

        const data = await response.json()
        setMedia((prev) => [...prev, { url: data.url, name: file.name, preview }])
      }
      toast({ title: "Subido", description: "Imagen agregada correctamente" })
    } catch (error) {
      toast({ title: "Error", description: "No se pudo subir el archivo", variant: "destructive" })
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const removeMedia = (index: number) => {
    setMedia((prev) => {
      const item = prev[index]
      if (item?.preview) URL.revokeObjectURL(item.preview)
      return prev.filter((_, i) => i !== index)
    })
  }

  const needsImage = platform === "instagram" || platform === "both"

  const isNonPublicMediaUrl = (url: string) => {
    if (!url) return true
    if (url.startsWith("/local-uploads/") || url.startsWith("data:")) return true
    if (url.startsWith("/objects/")) return false
    try {
      const parsed = new URL(url)
      const host = parsed.hostname.toLowerCase()
      if (host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0") return true
      return false
    } catch {
      return true
    }
  }

  const handleSubmit = async (immediate: boolean) => {
    if (!content.trim()) {
      toast({ title: "Error", description: "El contenido no puede estar vacío", variant: "destructive" })
      return
    }

    if (needsImage && media.length === 0) {
      toast({ 
        title: "Imagen requerida", 
        description: "Instagram requiere al menos una imagen para publicar", 
        variant: "destructive" 
      })
      return
    }

    setIsSubmitting(true)
    setPublishNow(immediate)

    try {
      let effectivePlatform = platform
      const hasNonPublicMedia = media.some((m) => isNonPublicMediaUrl(m.url))
      if (hasNonPublicMedia && (platform === "instagram" || platform === "both")) {
        if (platform === "instagram") {
          toast({
            title: "No se puede publicar en Instagram desde local",
            description: "La imagen no es pública. Usa Facebook o configura almacenamiento público.",
            variant: "destructive",
          })
          return
        }
        effectivePlatform = "facebook"
        setPlatform("facebook")
        toast({
          title: "Ajuste automático",
          description: "La imagen es local/no pública. Se publicará solo en Facebook.",
        })
      }

      const post = await createPost({
        platform: effectivePlatform,
        content: content.trim(),
        mediaUrls: media.length > 0 ? media.map((m) => m.url) : undefined,
        scheduledAt: scheduledAt || undefined,
      })

      if (immediate) {
        const result = await publishPost(post.id)
        const success = result.instagram?.success || result.facebook?.success
        
        if (success) {
          toast({ title: "Publicado", description: "Tu contenido se ha publicado exitosamente" })
        } else {
          const errorMsg = result.instagram?.error || result.facebook?.error || "Error desconocido"
          toast({ title: "Error al publicar", description: errorMsg, variant: "destructive" })
        }
      } else if (scheduledAt) {
        toast({ title: "Programado", description: `Post programado para ${new Date(scheduledAt).toLocaleString()}` })
      } else {
        toast({ title: "Guardado", description: "Post guardado como borrador" })
      }

      media.forEach((m) => m.preview && URL.revokeObjectURL(m.preview))
      setContent("")
      setScheduledAt("")
      setMedia([])
      setOpen(false)
      onSuccess?.()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al crear el post",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
      setPublishNow(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Nuevo post
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[550px] max-h-[85vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-2 flex-shrink-0">
          <DialogTitle>Crear publicación</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6">
          <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Plataforma</Label>
            <Select value={platform} onValueChange={(v) => setPlatform(v as typeof platform)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="both">
                  <div className="flex items-center gap-2">
                    <Instagram className="h-4 w-4 text-pink-500" />
                    <Facebook className="h-4 w-4 text-blue-500" />
                    <span>Ambas plataformas</span>
                  </div>
                </SelectItem>
                <SelectItem value="instagram">
                  <div className="flex items-center gap-2">
                    <Instagram className="h-4 w-4 text-pink-500" />
                    <span>Solo Instagram</span>
                  </div>
                </SelectItem>
                <SelectItem value="facebook">
                  <div className="flex items-center gap-2">
                    <Facebook className="h-4 w-4 text-blue-500" />
                    <span>Solo Facebook</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>
                Imagen {needsImage && <span className="text-destructive">*</span>}
                <span className="text-muted-foreground text-xs ml-2">({media.length}/{MAX_MEDIA})</span>
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleGenerateImage}
                disabled={generatingImage || media.length >= MAX_MEDIA}
                className="gap-1 text-xs"
              >
                {generatingImage ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Wand2 className="h-3 w-3" />
                )}
                Generar imagen con IA
              </Button>
            </div>
            <div className="border-2 border-dashed rounded-lg p-4">
              {generatingImage ? (
                <div className="w-full py-8 flex flex-col items-center gap-2 text-muted-foreground">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <span className="text-sm">Generando imagen con IA...</span>
                  <span className="text-xs">Esto puede tomar 15-30 segundos</span>
                </div>
              ) : media.length > 0 ? (
                <div className="grid grid-cols-4 gap-2">
                  {media.map((item, index) => (
                    <div key={index} className="relative aspect-square rounded-lg overflow-hidden bg-muted group">
                      <img 
                        src={item.preview} 
                        alt={item.name}
                        className="w-full h-full object-cover cursor-pointer transition-opacity group-hover:opacity-80"
                        onClick={() => setPreviewImage({ url: item.url || item.preview, name: item.name })}
                        onError={(e) => {
                          console.error("Image load error:", item.preview);
                          (e.target as HTMLImageElement).src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect fill='%23ddd' width='100' height='100'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%23999'%3EError%3C/text%3E%3C/svg%3E";
                        }}
                      />
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                        <span className="text-xs text-white bg-black/50 px-2 py-1 rounded">Ver grande</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeMedia(index)}
                        className="absolute top-1 right-1 p-1 bg-destructive text-destructive-foreground rounded-full hover:bg-destructive/90"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  {media.length < MAX_MEDIA && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="aspect-square rounded-lg border-2 border-dashed flex items-center justify-center hover:bg-muted transition-colors"
                      disabled={uploading}
                    >
                      {uploading ? (
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                      ) : (
                        <Plus className="h-6 w-6 text-muted-foreground" />
                      )}
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-8 flex flex-col items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
                  disabled={uploading}
                >
                  {uploading ? (
                    <Loader2 className="h-8 w-8 animate-spin" />
                  ) : (
                    <>
                      <Upload className="h-8 w-8" />
                      <span className="text-sm">Clic para subir imagen</span>
                    </>
                  )}
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                multiple
                className="hidden"
                onChange={handleFileUpload}
              />
            </div>
            {needsImage && media.length === 0 && (
              <p className="text-xs text-destructive">Instagram requiere al menos una imagen</p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Contenido</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleGenerateAI}
                disabled={aiLoading}
                className="gap-1 text-xs"
              >
                {aiLoading ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                {media.length > 0 ? "Generar con IA (usa imagen)" : "Generar con IA"}
              </Button>
            </div>
            <Textarea
              placeholder="Escribe tu publicación aquí..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={8}
              maxLength={2200}
              className="min-h-[150px] resize-y"
            />
            <p className="text-xs text-muted-foreground text-right">
              {content.length}/2200 caracteres
            </p>
          </div>

          <div className="space-y-2">
            <Label>Programar para (opcional)</Label>
            <Input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
            />
          </div>
          </div>
        </div>

        <div className="flex gap-2 px-6 pb-6 pt-2 border-t bg-background flex-shrink-0">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => handleSubmit(false)}
            disabled={isSubmitting || uploading}
          >
            {isSubmitting && !publishNow ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Clock className="h-4 w-4 mr-2" />
            )}
            {scheduledAt ? "Programar" : "Guardar borrador"}
          </Button>
          <Button
            className="flex-1"
            onClick={() => handleSubmit(true)}
            disabled={isSubmitting || uploading}
          >
            {isSubmitting && publishNow ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Send className="h-4 w-4 mr-2" />
            )}
            Publicar ahora
          </Button>
        </div>
      </DialogContent>

      {previewImage && (
        <div 
          className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-w-5xl max-h-[92vh] w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <img 
              src={previewImage.url}
              alt={previewImage.name || "Vista previa"}
              className="w-full h-full object-contain rounded-lg"
            />
            <div className="absolute top-4 right-4 flex gap-2">
              <a
                href={previewImage.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 text-xs bg-white/90 text-black rounded-md hover:bg-white transition-colors"
              >
                Abrir original
              </a>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="p-2 bg-white/90 text-black rounded-full hover:bg-white transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white text-sm bg-black/55 px-4 py-2 rounded">
              Vista ampliada
            </p>
          </div>
        </div>
      )}
    </Dialog>
  )
}
