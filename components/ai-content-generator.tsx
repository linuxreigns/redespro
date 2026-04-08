"use client";

import { useState, useEffect } from "react";
import { useAIContent } from "@/hooks/use-ai-content";
import { useOnboarding } from "@/lib/onboarding-context";
import { useUserMedia } from "@/hooks/use-user-media";
import { usePosts } from "@/hooks/use-posts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sparkles, Copy, RefreshCw, Check, ImageIcon, CheckCircle2, Send, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ActiveProfileContextResponse {
  activeProfile?: {
    pageName: string
  }
  context?: {
    businessType?: string
    businessDescription?: string
    goals?: string[]
    brandTone?: string
  }
}

interface AIContentGeneratorProps {
  contentType: "caption" | "post" | "story";
  buttonText?: string;
  variant?: "default" | "outline" | "secondary";
  size?: "default" | "sm" | "lg";
  fileNames?: string[];
}

export function AIContentGenerator({
  contentType,
  buttonText = "Generar con IA",
  variant = "outline",
  size = "default",
  fileNames = [],
  onImageSelected,
}: AIContentGeneratorProps & { onImageSelected?: (url: string, name: string) => void }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{ url: string; name: string } | null>(null);
  const [activeProfileContext, setActiveProfileContext] = useState<ActiveProfileContextResponse | null>(null);
  const { data } = useOnboarding();
  const { content, loading, error, generateContent, clearContent } = useAIContent();
  const { files: userMedia, loading: mediaLoading } = useUserMedia();
  const { createPost, publishPost } = usePosts();
  const { toast } = useToast();

  const contentTypeLabels = {
    caption: "Caption Instagram/Facebook",
    post: "Post largo",
    story: "Story Text",
  };

  useEffect(() => {
    if (!open) return;

    let mounted = true;
    const loadContext = async () => {
      try {
        const response = await fetch(`/api/profile-context/active?_ts=${Date.now()}`, {
          credentials: "include",
          cache: "no-store",
        });

        if (!response.ok) {
          if (mounted) setActiveProfileContext(null);
          return;
        }

        const payload = (await response.json()) as ActiveProfileContextResponse;
        if (mounted) setActiveProfileContext(payload);
      } catch {
        if (mounted) setActiveProfileContext(null);
      }
    };

    void loadContext();
    return () => {
      mounted = false;
    };
  }, [open]);

  const resolveBusinessContext = () => {
    const ctx = activeProfileContext?.context;
    const activePageName = activeProfileContext?.activeProfile?.pageName;
    const profile = data.businessProfile;

    return {
      businessType: ctx?.businessType?.trim() || profile.businessType || "general",
      businessDescription:
        ctx?.businessDescription?.trim() ||
        profile.businessDescription ||
        (activePageName ? `Negocio asociado a la página ${activePageName}.` : "Negocio local enfocado en crecimiento en redes sociales."),
      objective:
        (Array.isArray(ctx?.goals) && ctx.goals.length > 0 ? ctx.goals[0] : "") ||
        profile.objective ||
        "generar más interacción",
      tone: ctx?.brandTone?.trim() || data.brandRules.tone || "profesional",
      city: profile.city,
    };
  };

  const handleGenerate = async () => {
    try {
      const imageContext = selectedImage ? [selectedImage.name] : fileNames.length > 0 ? fileNames : undefined;
      const businessContext = resolveBusinessContext();
      await generateContent({
        businessType: businessContext.businessType,
        businessDescription: businessContext.businessDescription,
        objective: businessContext.objective,
        tone: businessContext.tone,
        contentType,
        includeHashtags: true,
        includeEmojis: true,
        fileNames: imageContext,
        city: businessContext.city,
      });
    } catch (err) {
      toast({
        title: "Error",
        description: "No pudimos generar el contenido. Intenta de nuevo.",
        variant: "destructive",
      });
    }
  };

  const handleSelectImage = (file: { url: string; name: string }) => {
    setSelectedImage(file);
    onImageSelected?.(file.url, file.name);
  };

  const handleCopy = () => {
    if (content) {
      navigator.clipboard.writeText(content);
      setCopied(true);
      toast({
        title: "Copiado",
        description: "El contenido ha sido copiado al portapapeles",
      });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePublishNow = async () => {
    if (!content) return;
    
    if (!selectedImage) {
      toast({
        title: "Imagen requerida",
        description: "Selecciona una imagen para publicar en Instagram",
        variant: "destructive",
      });
      return;
    }

    setPublishing(true);
    try {
      const post = await createPost({
        platform: "both",
        content: content.trim(),
        mediaUrls: [selectedImage.url],
      });

      const result = await publishPost(post.id);
      const success = result.instagram?.success || result.facebook?.success;

      if (success) {
        toast({
          title: "Publicado",
          description: "Tu contenido se ha publicado exitosamente",
        });
        handleClose();
      } else {
        const errorMsg = result.instagram?.error || result.facebook?.error || "Error desconocido";
        toast({
          title: "Error al publicar",
          description: errorMsg,
          variant: "destructive",
        });
      }
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "No pudimos publicar el contenido",
        variant: "destructive",
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleClose = () => {
    clearContent();
    setSelectedImage(null);
    setOpen(false);
  };

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        variant={variant}
        size={size}
        className="gap-2"
      >
        <Sparkles className="h-4 w-4" />
        {buttonText}
      </Button>

      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-2xl h-[90vh] sm:h-auto sm:max-h-[85vh] flex flex-col p-0">
          <DialogHeader className="px-6 pt-6 pb-2 shrink-0">
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-yellow-500" />
              Generador de contenido con IA
            </DialogTitle>
            <DialogDescription>
              Genera {contentTypeLabels[contentType].toLowerCase()} automáticamente
              basado en el perfil de tu negocio
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="flex-1 px-6">
            <div className="space-y-4 pb-4">
            {/* Info Cards */}
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-lg bg-muted p-2">
                <p className="text-muted-foreground text-xs">Negocio</p>
                <p className="font-medium line-clamp-1">
                  {resolveBusinessContext().businessType}
                </p>
              </div>
              <div className="rounded-lg bg-muted p-2">
                <p className="text-muted-foreground text-xs">Tono</p>
                <p className="font-medium capitalize">{resolveBusinessContext().tone}</p>
              </div>
            </div>

            {/* User Images Gallery */}
            {userMedia.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-muted-foreground" />
                  <p className="text-sm font-medium">Selecciona una imagen (opcional)</p>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {userMedia.slice(0, 8).map((file, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => handleSelectImage(file)}
                      className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                        selectedImage?.url === file.url
                          ? "border-primary ring-2 ring-primary/20"
                          : "border-transparent hover:border-muted-foreground/30"
                      }`}
                    >
                      <img
                        src={file.url}
                        alt={file.name}
                        className="w-full h-full object-cover"
                      />
                      {selectedImage?.url === file.url && (
                        <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                          <CheckCircle2 className="h-6 w-6 text-primary" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
                {selectedImage && (
                  <p className="text-xs text-muted-foreground">
                    Imagen seleccionada: {selectedImage.name}
                  </p>
                )}
              </div>
            )}

            {userMedia.length === 0 && !mediaLoading && (
              <div className="rounded-lg border border-dashed p-3 text-center">
                <p className="text-sm text-muted-foreground">
                  No tienes imágenes subidas. Sube imágenes en el Plan de Marketing.
                </p>
              </div>
            )}

            {/* Content Display */}
            {content ? (
              <Card className="border-green-200 bg-green-50">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">
                      {contentTypeLabels[contentType]}
                    </CardTitle>
                    <Badge variant="outline" className="bg-green-100 text-green-800">
                      Generado
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Textarea
                    value={content}
                    readOnly
                    className="min-h-[200px] max-h-[300px] resize-y bg-white overflow-y-auto"
                  />
                  <div className="flex gap-2">
                    <Button
                      onClick={handleCopy}
                      variant="secondary"
                      className="flex-1 gap-2"
                    >
                      {copied ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                      {copied ? "Copiado" : "Copiar"}
                    </Button>
                    <Button
                      onClick={handleGenerate}
                      variant="outline"
                      className="gap-2"
                      disabled={loading}
                    >
                      <RefreshCw className="h-4 w-4" />
                      Regenerar
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : error ? (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="pt-6">
                  <p className="text-sm text-red-800">{error}</p>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground text-center">
                    Haz clic en generar para crear contenido con IA
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Action Buttons */}
            </div>
          </ScrollArea>

          <div className="flex gap-2 px-6 pb-6 pt-2 border-t shrink-0">
            {content && selectedImage ? (
              <Button
                onClick={handlePublishNow}
                disabled={publishing || loading}
                className="flex-1 gap-2"
              >
                {publishing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Publicando...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Publicar ahora
                  </>
                )}
              </Button>
            ) : (
              <Button
                onClick={handleGenerate}
                disabled={loading}
                className="flex-1 gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generando...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generar contenido
                  </>
                )}
              </Button>
            )}
            <Button onClick={handleClose} variant="outline">
              Cerrar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
