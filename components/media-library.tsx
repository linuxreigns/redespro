"use client";

import { useState } from "react";
import {
  Image,
  Video,
  Star,
  StarOff,
  Trash2,
  Folder,
  Search,
  Filter,
  Grid3x3,
  List,
  Plus,
  MoreVertical,
  Tag,
} from "lucide-react";
import { useMediaLibrary, type MediaFile, type MediaCollection } from "@/hooks/use-media-library";
import { MediaUploader } from "@/components/media-uploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export function MediaLibrary() {
  const {
    files,
    collections,
    stats,
    isLoading,
    filters,
    uploadFile,
    updateMedia,
    deleteMedia,
    createCollection,
    deleteCollection,
    toggleFavorite,
    updateFilters,
    refresh,
  } = useMediaLibrary();

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedFile, setSelectedFile] = useState<MediaFile | null>(null);
  const [showUploader, setShowUploader] = useState(false);
  const [showNewCollection, setShowNewCollection] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState("");
  const [selectedCollection, setSelectedCollection] = useState<string | undefined>();

  const handleFileClick = (file: MediaFile) => {
    setSelectedFile(file);
  };

  const handleToggleFavorite = async (file: MediaFile) => {
    await toggleFavorite(file.id, file.isFavorite);
  };

  const handleDelete = async (file: MediaFile) => {
    if (confirm(`¿Archivar "${file.fileName}"?`)) {
      await deleteMedia(file.id);
      if (selectedFile?.id === file.id) setSelectedFile(null);
    }
  };

  const handleCreateCollection = async () => {
    if (!newCollectionName.trim()) return;
    await createCollection(newCollectionName.trim());
    setNewCollectionName("");
    setShowNewCollection(false);
  };

  const handleDeleteCollection = async (collection: MediaCollection) => {
    if (confirm(`¿Eliminar colección "${collection.name}"? Los archivos no se eliminarán.`)) {
      await deleteCollection(collection.id);
      if (selectedCollection === collection.id) setSelectedCollection(undefined);
    }
  };

  const getFileIcon = (file: MediaFile) => {
    if (file.mimeType.startsWith("image/")) return <Image className="h-8 w-8 text-blue-500" />;
    if (file.mimeType.startsWith("video/")) return <Video className="h-8 w-8 text-purple-500" />;
    return <Image className="h-8 w-8 text-gray-500" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Cargando biblioteca...</p>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-6">
      {/* Sidebar - Collections */}
      <div className="w-64 flex-shrink-0">
        <div className="sticky top-0 space-y-4">
          {/* Stats */}
          {stats && (
            <div className="p-4 rounded-lg border bg-card">
              <h3 className="font-semibold mb-3">Estadísticas</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total archivos</span>
                  <span className="font-medium">{stats.totalFiles}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Imágenes</span>
                  <span className="font-medium">{stats.imageCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Videos</span>
                  <span className="font-medium">{stats.videoCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Favoritos</span>
                  <span className="font-medium">{stats.favoriteCount}</span>
                </div>
              </div>
            </div>
          )}

          {/* Collections */}
          <div className="p-4 rounded-lg border bg-card">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold">Colecciones</h3>
              <Dialog open={showNewCollection} onOpenChange={setShowNewCollection}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-6 w-6">
                    <Plus className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Nueva Colección</DialogTitle>
                    <DialogDescription>
                      Crea una nueva colección para organizar tus archivos
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <Input
                      placeholder="Nombre de la colección"
                      value={newCollectionName}
                      onChange={(e) => setNewCollectionName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleCreateCollection()}
                    />
                    <Button onClick={handleCreateCollection} className="w-full">
                      Crear Colección
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            <ScrollArea className="h-48">
              <div className="space-y-1">
                <button
                  className={cn(
                    "w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors",
                    !selectedCollection
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted"
                  )}
                  onClick={() => setSelectedCollection(undefined)}
                >
                  <Folder className="h-4 w-4" />
                  Todos los archivos
                </button>
                <button
                  className={cn(
                    "w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors",
                    filters.isFavorite
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted"
                  )}
                  onClick={() => updateFilters({ isFavorite: filters.isFavorite ? undefined : true })}
                >
                  <Star className="h-4 w-4" />
                  Favoritos
                </button>
                {collections.map((collection) => (
                  <div key={collection.id} className="group flex items-center">
                    <button
                      className={cn(
                        "flex-1 flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors",
                        selectedCollection === collection.id
                          ? "bg-primary text-primary-foreground"
                          : "hover:bg-muted"
                      )}
                      onClick={() => {
                        setSelectedCollection(collection.id);
                        updateFilters({ collectionId: collection.id, isFavorite: undefined });
                      }}
                    >
                      <Folder className="h-4 w-4" />
                      <span className="truncate">{collection.name}</span>
                      <Badge variant="secondary" className="ml-auto text-xs">
                        {collection.fileCount}
                      </Badge>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100"
                      onClick={() => handleDeleteCollection(collection)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <div className="flex items-center gap-4 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar archivos..."
              className="pl-10"
              value={filters.searchQuery || ""}
              onChange={(e) => updateFilters({ searchQuery: e.target.value })}
            />
          </div>
          <Select
            value={filters.fileType || "all"}
            onValueChange={(value: any) => updateFilters({ fileType: value === "all" ? undefined : value })}
          >
            <SelectTrigger className="w-[150px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="image">Imágenes</SelectItem>
              <SelectItem value="video">Videos</SelectItem>
              <SelectItem value="gif">GIFs</SelectItem>
            </SelectContent>
          </Select>
          <Dialog open={showUploader} onOpenChange={setShowUploader}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Subir Archivos
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Subir Archivos</DialogTitle>
                <DialogDescription>
                  Sube imágenes o videos a tu biblioteca
                </DialogDescription>
              </DialogHeader>
              <MediaUploader
                collectionId={selectedCollection}
                collectionName={selectedCollection
                  ? collections.find((c) => c.id === selectedCollection)?.name
                  : undefined}
                onUploadComplete={() => {
                  setShowUploader(false);
                  refresh();
                }}
              />
            </DialogContent>
          </Dialog>
          <div className="flex items-center gap-1 border rounded-md">
            <Button
              variant={viewMode === "grid" ? "secondary" : "ghost"}
              size="icon"
              className="h-8 w-8"
              onClick={() => setViewMode("grid")}
            >
              <Grid3x3 className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "secondary" : "ghost"}
              size="icon"
              className="h-8 w-8"
              onClick={() => setViewMode("list")}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Files Grid/List */}
        {files.length === 0 ? (
          <div className="flex-1 flex items-center justify-center border rounded-lg">
            <div className="text-center p-8">
              <Image className="h-16 w-16 mx-auto text-muted-foreground/50" />
              <h3 className="mt-4 text-lg font-medium">No hay archivos</h3>
              <p className="text-muted-foreground mt-1">
                Sube tu primer archivo para comenzar
              </p>
              <Button className="mt-4" onClick={() => setShowUploader(true)}>
                Subir Archivos
              </Button>
            </div>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 overflow-auto">
            {files.map((file) => (
              <div
                key={file.id}
                className={cn(
                  "group relative aspect-square rounded-lg border bg-card overflow-hidden cursor-pointer transition-colors",
                  selectedFile?.id === file.id ? "ring-2 ring-primary" : "hover:border-primary/50"
                )}
                onClick={() => handleFileClick(file)}
              >
                {file.mimeType.startsWith("image/") ? (
                  <img
                    src={file.thumbnailUrl || file.fileUrl}
                    alt={file.fileName}
                    className="w-full h-full object-cover"
                  />
                ) : file.mimeType.startsWith("video/") ? (
                  <div className="w-full h-full flex items-center justify-center bg-muted">
                    <Video className="h-12 w-12 text-muted-foreground" />
                  </div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-muted">
                    <Image className="h-12 w-12 text-muted-foreground" />
                  </div>
                )}
                
                {/* Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="absolute bottom-0 left-0 right-0 p-3">
                    <p className="text-white text-sm font-medium truncate">{file.fileName}</p>
                    <p className="text-white/70 text-xs">{formatFileSize(file.fileSize)}</p>
                  </div>
                </div>

                {/* Favorite button */}
                <button
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleFavorite(file);
                  }}
                >
                  {file.isFavorite ? (
                    <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                  ) : (
                    <StarOff className="h-4 w-4 text-muted-foreground" />
                  )}
                </button>

                {/* More menu */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      className="absolute top-2 right-10 p-1.5 rounded-full bg-white/90 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleToggleFavorite(file)}>
                      {file.isFavorite ? "Quitar de favoritos" : "Agregar a favoritos"}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleDelete(file)}>
                      Archivar
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))}
          </div>
        ) : (
          <div className="border rounded-lg overflow-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium">Archivo</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Tipo</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Tamaño</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Colección</th>
                  <th className="px-4 py-3 text-left text-sm font-medium">Fecha</th>
                  <th className="px-4 py-3 text-right text-sm font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {files.map((file) => (
                  <tr
                    key={file.id}
                    className={cn(
                      "border-t hover:bg-muted/50 cursor-pointer",
                      selectedFile?.id === file.id && "bg-muted"
                    )}
                    onClick={() => handleFileClick(file)}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {getFileIcon(file)}
                        <span className="font-medium truncate max-w-[200px]">{file.fileName}</span>
                        {file.isFavorite && <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline">
                        {file.mimeType.split("/")[0]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {formatFileSize(file.fileSize)}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {file.collectionName || "-"}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {new Date(file.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleFavorite(file);
                          }}
                        >
                          {file.isFavorite ? (
                            <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                          ) : (
                            <StarOff className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(file);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* File Detail Panel */}
      {selectedFile && (
        <div className="w-80 flex-shrink-0 border-l bg-card p-4 overflow-auto">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Detalles</h3>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setSelectedFile(null)}>
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M18 6L6 18M6 6l12 12" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </Button>
          </div>

          {/* Preview */}
          <div className="aspect-square rounded-lg bg-muted mb-4 overflow-hidden">
            {selectedFile.mimeType.startsWith("image/") ? (
              <img
                src={selectedFile.fileUrl}
                alt={selectedFile.fileName}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Video className="h-12 w-12 text-muted-foreground" />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-muted-foreground">Nombre</p>
              <p className="font-medium truncate">{selectedFile.fileName}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Tipo</p>
              <p>{selectedFile.mimeType}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Tamaño</p>
              <p>{formatFileSize(selectedFile.fileSize)}</p>
            </div>
            {selectedFile.width && selectedFile.height && (
              <div>
                <p className="text-muted-foreground">Dimensiones</p>
                <p>{selectedFile.width} x {selectedFile.height}</p>
              </div>
            )}
            {selectedFile.collectionName && (
              <div>
                <p className="text-muted-foreground">Colección</p>
                <p>{selectedFile.collectionName}</p>
              </div>
            )}
            {selectedFile.tags && selectedFile.tags.length > 0 && (
              <div>
                <p className="text-muted-foreground mb-1">Tags</p>
                <div className="flex flex-wrap gap-1">
                  {selectedFile.tags.map((tag, i) => (
                    <Badge key={i} variant="secondary" className="text-xs">
                      <Tag className="h-3 w-3 mr-1" />
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {selectedFile.aiDescription && (
              <div>
                <p className="text-muted-foreground mb-1">Descripción (IA)</p>
                <p className="text-muted-foreground">{selectedFile.aiDescription}</p>
              </div>
            )}
            <div className="pt-4 border-t">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => handleToggleFavorite(selectedFile)}
              >
                {selectedFile.isFavorite ? (
                  <>
                    <StarOff className="h-4 w-4 mr-2" />
                    Quitar de favoritos
                  </>
                ) : (
                  <>
                    <Star className="h-4 w-4 mr-2" />
                    Agregar a favoritos
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
