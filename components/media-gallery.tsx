"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X, ZoomIn, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Image from "next/image";

interface MediaFile {
  url: string;
  name: string;
  type: string;
}

interface MediaGalleryProps {
  files: MediaFile[];
  onRemove?: (index: number) => void;
  onSelect?: (index: number) => void;
  onCreatePost?: (file: MediaFile) => void;
  editable?: boolean;
}

export function MediaGallery({
  files,
  onRemove,
  onSelect,
  onCreatePost,
  editable = false,
}: MediaGalleryProps) {
  const [previewFile, setPreviewFile] = useState<MediaFile | null>(null);

  if (files.length === 0) {
    return (
      <div className="text-center p-6 rounded-lg border border-dashed">
        <p className="text-muted-foreground">Sin archivos subidos</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {files.map((file, index) => (
          <Card key={index} className="overflow-hidden group">
            <div 
              className="relative w-full h-40 bg-muted cursor-pointer"
              onClick={() => setPreviewFile(file)}
            >
              {file.type.startsWith("image/") ? (
                <Image
                  src={file.url}
                  alt={file.name}
                  fill
                  className="object-cover"
                />
              ) : file.type.startsWith("video/") ? (
                <>
                  <video
                    src={file.url}
                    className="w-full h-full object-cover"
                    muted
                    playsInline
                    preload="metadata"
                    onMouseEnter={(e) => e.currentTarget.play()}
                    onMouseLeave={(e) => {
                      e.currentTarget.pause()
                      e.currentTarget.currentTime = 0
                    }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="bg-black/50 rounded-full p-2">
                      <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <p className="text-sm text-muted-foreground">Archivo</p>
                </div>
              )}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                <ZoomIn className="w-8 h-8 text-white drop-shadow-lg" />
              </div>
            </div>
            <CardContent className="p-3 space-y-2">
              <p className="text-sm font-medium truncate">{file.name}</p>
              <div className="flex gap-2">
                {onCreatePost && (
                  <Button
                    variant="default"
                    size="sm"
                    className="flex-1 gap-1"
                    onClick={() => onCreatePost(file)}
                  >
                    <Plus className="h-3 w-3" />
                    Crear Post
                  </Button>
                )}
                {onSelect && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => onSelect(index)}
                  >
                    Usar
                  </Button>
                )}
                {editable && onRemove && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => onRemove(index)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!previewFile} onOpenChange={(open) => !open && setPreviewFile(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] p-0 overflow-hidden">
          <DialogHeader className="p-4 pb-0">
            <DialogTitle className="truncate pr-8">{previewFile?.name}</DialogTitle>
          </DialogHeader>
          <div className="p-4 pt-2">
            {previewFile?.type.startsWith("image/") ? (
              <div className="relative w-full aspect-video bg-muted rounded-lg overflow-hidden">
                <Image
                  src={previewFile.url}
                  alt={previewFile.name}
                  fill
                  className="object-contain"
                />
              </div>
            ) : previewFile?.type.startsWith("video/") ? (
              <video
                src={previewFile.url}
                className="w-full max-h-[70vh] rounded-lg"
                controls
                autoPlay
              />
            ) : null}
            {onCreatePost && previewFile && (
              <div className="mt-4 flex justify-end">
                <Button onClick={() => {
                  onCreatePost(previewFile)
                  setPreviewFile(null)
                }} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Crear Post con este archivo
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
