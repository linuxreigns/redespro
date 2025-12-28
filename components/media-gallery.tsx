"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X, Download } from "lucide-react";
import Image from "next/image";

interface MediaGalleryProps {
  files: { url: string; name: string; type: string }[];
  onRemove?: (index: number) => void;
  onSelect?: (index: number) => void;
  editable?: boolean;
}

export function MediaGallery({
  files,
  onRemove,
  onSelect,
  editable = false,
}: MediaGalleryProps) {
  if (files.length === 0) {
    return (
      <div className="text-center p-6 rounded-lg border border-dashed">
        <p className="text-muted-foreground">Sin archivos subidos</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {files.map((file, index) => (
        <Card key={index} className="overflow-hidden">
          {file.type.startsWith("image/") ? (
            <div className="relative w-full h-40 bg-muted">
              <Image
                src={file.url}
                alt={file.name}
                fill
                className="object-cover"
              />
            </div>
          ) : (
            <div className="w-full h-40 bg-muted flex items-center justify-center">
              <p className="text-sm text-muted-foreground">Vídeo</p>
            </div>
          )}
          <CardContent className="p-3 space-y-2">
            <p className="text-sm font-medium truncate">{file.name}</p>
            <div className="flex gap-2">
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
  );
}
