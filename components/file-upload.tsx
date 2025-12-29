"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Upload, X, Image as ImageIcon, File } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getCsrfToken } from "@/hooks/use-csrf";

interface FileUploadProps {
  onFilesSelected?: (files: { url: string; name: string; type: string }[]) => void;
  maxFiles?: number;
  acceptedTypes?: string[];
}

export function FileUpload({
  onFilesSelected,
  maxFiles = 5,
  acceptedTypes = ["image/*", "video/*"],
}: FileUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<
    { url: string; name: string; type: string }[]
  >([]);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.currentTarget.files;
    if (!files) return;

    const filesArray = Array.from(files);

    if (filesArray.length > maxFiles) {
      setError(`Máximo ${maxFiles} archivos permitidos`);
      toast({
        title: "Error",
        description: `Máximo ${maxFiles} archivos permitidos`,
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const uploadedFilesList: { url: string; name: string; type: string }[] =
        [];

      for (const file of filesArray) {
        const formData = new FormData();
        formData.append("file", file);

        let csrfToken = getCsrfToken();
        if (!csrfToken) {
          try {
            const tokenResponse = await fetch("/api/csrf-token", {
              credentials: "include",
            });
            if (tokenResponse.ok) {
              const data = await tokenResponse.json();
              csrfToken = data.csrfToken;
            }
          } catch (e) {
            console.error("Error fetching CSRF token:", e);
          }
        }
        
        const headers: Record<string, string> = {};
        if (csrfToken) {
          headers["X-CSRF-Token"] = csrfToken;
        }
        
        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
          headers,
          credentials: "include",
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Upload failed");
        }

        const data = await response.json();
        uploadedFilesList.push({
          url: data.url,
          name: file.name,
          type: file.type,
        });
      }

      const newFiles = [...uploadedFiles, ...uploadedFilesList];
      setUploadedFiles(newFiles);
      onFilesSelected?.(newFiles);

      toast({
        title: "Éxito",
        description: `${filesArray.length} archivo(s) subido(s) correctamente`,
      });

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Error al subir archivo";
      setError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const removeFile = (index: number) => {
    const newFiles = uploadedFiles.filter((_, i) => i !== index);
    setUploadedFiles(newFiles);
    onFilesSelected?.(newFiles);
  };

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={acceptedTypes.join(",")}
        onChange={handleFileSelect}
        className="hidden"
      />

      {uploadedFiles.length === 0 ? (
        <Card
          className="border-dashed cursor-pointer hover:bg-accent/50 transition"
          onClick={() => fileInputRef.current?.click()}
        >
          <CardContent className="pt-6">
            <div className="text-center space-y-2">
              <div className="flex justify-center">
                <div className="rounded-lg bg-primary/10 p-3">
                  <Upload className="h-6 w-6 text-primary" />
                </div>
              </div>
              <div>
                <p className="font-semibold">Arrastra archivos aquí</p>
                <p className="text-sm text-muted-foreground">
                  o haz clic para seleccionar (máximo {maxFiles} archivos)
                </p>
              </div>
              <Button variant="outline" size="sm" disabled={uploading}>
                {uploading ? "Subiendo..." : "Seleccionar archivos"}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {uploadedFiles.map((file, index) => (
            <Card key={index}>
              <CardContent className="pt-4 flex items-center justify-between">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  {file.type.startsWith("image/") ? (
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <ImageIcon className="h-5 w-5 text-primary" />
                    </div>
                  ) : (
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <File className="h-5 w-5 text-primary" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {file.type.split("/")[1]}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeFile(index)}
                  className="h-8 w-8"
                >
                  <X className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))}

          {uploadedFiles.length < maxFiles && (
            <Button
              variant="outline"
              className="w-full gap-2"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              <Upload className="h-4 w-4" />
              {uploading ? "Subiendo..." : "Agregar más archivos"}
            </Button>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-lg bg-destructive/10 p-3">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}
    </div>
  );
}
