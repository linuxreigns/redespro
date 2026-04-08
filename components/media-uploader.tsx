"use client";

import { useState, useRef, useCallback } from "react";
import { Upload, X, Image, Video, File } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMediaLibrary } from "@/hooks/use-media-library";

interface MediaUploaderProps {
  onUploadComplete?: () => void;
  collectionId?: string;
  collectionName?: string;
}

export function MediaUploader({ onUploadComplete, collectionId, collectionName }: MediaUploaderProps) {
  const { uploadFile, isUploading } = useMediaLibrary();
  const [dragActive, setDragActive] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<Array<{ file: File; progress: number; status: "pending" | "uploading" | "success" | "error" }>>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback((files: FileList | null) => {
    if (!files) return;

    const queueStartIndex = uploadQueue.length;
    const newFiles = Array.from(files).map((file) => ({
      file,
      progress: 0,
      status: "pending" as const,
    }));

    setUploadQueue((prev) => [...prev, ...newFiles]);

    const uploadTasks = newFiles.map(async (item, index) => {
      const { file } = item;
      const queueIndex = queueStartIndex + index;
      
      // Validate file type
      const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp", "video/mp4"];
      if (!allowedTypes.includes(file.type)) {
        setUploadQueue((prev) =>
          prev.map((f, i) => (i === queueIndex ? { ...f, status: "error" } : f))
        );
        return false;
      }

      // Validate file size (50MB max)
      if (file.size > 50 * 1024 * 1024) {
        setUploadQueue((prev) =>
          prev.map((f, i) => (i === queueIndex ? { ...f, status: "error" } : f))
        );
        return false;
      }

      // Upload
      setUploadQueue((prev) =>
        prev.map((f, i) => (i === queueIndex ? { ...f, status: "uploading", progress: 50 } : f))
      );

      try {
        await uploadFile(file, collectionId, collectionName);
        setUploadQueue((prev) =>
          prev.map((f, i) => (i === queueIndex ? { ...f, status: "success", progress: 100 } : f))
        );
        return true;
      } catch (error) {
        setUploadQueue((prev) =>
          prev.map((f, i) => (i === queueIndex ? { ...f, status: "error" } : f))
        );
        return false;
      }
    });

    void Promise.allSettled(uploadTasks).then(() => {
      setUploadQueue([]);
      onUploadComplete?.();
    });
  }, [uploadQueue.length, uploadFile, collectionId, collectionName, onUploadComplete]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
  }, [handleFiles]);

  const getFileIcon = (file: File) => {
    if (file.type.startsWith("image/")) return <Image className="h-8 w-8 text-blue-500" />;
    if (file.type.startsWith("video/")) return <Video className="h-8 w-8 text-purple-500" />;
    return <File className="h-8 w-8 text-gray-500" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
  };

  return (
    <div className="w-full">
      {/* Drop Zone */}
      <div
        className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          dragActive
            ? "border-primary bg-primary/5"
            : "border-muted-foreground/25 hover:border-primary/50"
        } ${isUploading ? "opacity-50 pointer-events-none" : ""}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,video/*"
          className="hidden"
          onChange={handleChange}
          disabled={isUploading}
        />

        <div className="flex flex-col items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
            <Upload className="h-8 w-8 text-primary" />
          </div>
          <div>
            <p className="text-lg font-medium">Arrastra y suelta archivos aquí</p>
            <p className="text-sm text-muted-foreground mt-1">
              o haz clic para seleccionar (imágenes y videos, máx 50MB)
            </p>
          </div>
          <Button
            onClick={() => inputRef.current?.click()}
            disabled={isUploading}
          >
            Seleccionar Archivos
          </Button>
        </div>
      </div>

      {/* Upload Queue */}
      {uploadQueue.length > 0 && (
        <div className="mt-4 space-y-2">
          <h4 className="text-sm font-medium">Archivos subiendo ({uploadQueue.length})</h4>
          {uploadQueue.map((item, index) => (
            <div
              key={index}
              className="flex items-center gap-3 p-3 rounded-lg border bg-card"
            >
              {getFileIcon(item.file)}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{item.file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(item.file.size)}
                </p>
                {item.status === "uploading" && (
                  <div className="mt-1 h-1 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {item.status === "success" && (
                  <span className="text-green-600 text-sm">✓</span>
                )}
                {item.status === "error" && (
                  <span className="text-red-600 text-sm">✗</span>
                )}
                {item.status === "uploading" && (
                  <span className="text-sm text-muted-foreground">{item.progress}%</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
