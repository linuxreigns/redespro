"use client";

import { useState, useEffect, useCallback } from "react";
import { csrfFetch } from "./use-csrf";
import { toast } from "sonner";

export interface MediaFile {
  id: string;
  userId: string;
  fileName: string;
  originalName: string;
  fileUrl: string;
  thumbnailUrl?: string | null;
  fileType: string;
  fileSize: number;
  mimeType: string;
  width?: number | null;
  height?: number | null;
  duration?: number | null;
  collectionId?: string | null;
  collectionName?: string | null;
  tags?: string[] | null;
  aiDescription?: string | null;
  aiTags?: string[] | null;
  aiColors?: string[] | null;
  aiObjects?: string[] | null;
  usageCount: number;
  lastUsedAt?: string | null;
  isPublic: boolean;
  isFavorite: boolean;
  isArchived: boolean;
  source: string;
  sourceUrl?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MediaCollection {
  id: string;
  userId: string;
  name: string;
  description?: string | null;
  coverImageId?: string | null;
  fileCount: number;
  color?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MediaStats {
  totalFiles: number;
  totalSize: number;
  imageCount: number;
  videoCount: number;
  favoriteCount: number;
  collectionCount: number;
}

export interface MediaFilters {
  fileType?: "image" | "video" | "gif" | "all";
  collectionId?: string;
  isFavorite?: boolean;
  searchQuery?: string;
  sortBy?: "createdAt" | "fileName" | "usageCount";
  sortOrder?: "asc" | "desc";
}

export function useMediaLibrary() {
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [collections, setCollections] = useState<MediaCollection[]>([]);
  const [stats, setStats] = useState<MediaStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [filters, setFilters] = useState<MediaFilters>({});

  // Fetch files
  const fetchFiles = useCallback(async (filters?: MediaFilters) => {
    try {
      const params = new URLSearchParams();
      if (filters?.fileType) params.append("fileType", filters.fileType);
      if (filters?.collectionId) params.append("collectionId", filters.collectionId);
      if (filters?.isFavorite !== undefined) params.append("isFavorite", String(filters.isFavorite));
      if (filters?.searchQuery) params.append("searchQuery", filters.searchQuery);
      if (filters?.sortBy) params.append("sortBy", filters.sortBy);
      if (filters?.sortOrder) params.append("sortOrder", filters.sortOrder);

      const res = await fetch(`/api/media-library?${params.toString()}`, {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Failed to fetch files");
      const data = await res.json();
      const currentFiles = Array.isArray(data.files) ? data.files : [];
      setFiles(currentFiles);
    } catch (error) {
      console.error("Error fetching files:", error);
    }
  }, []);

  // Fetch collections
  const fetchCollections = useCallback(async () => {
    try {
      const res = await fetch("/api/media-library/collections", {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Failed to fetch collections");
      const data = await res.json();
      setCollections(data.collections);
    } catch (error) {
      console.error("Error fetching collections:", error);
    }
  }, []);

  // Fetch stats
  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/media-library/stats", {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Failed to fetch stats");
      const data = await res.json();
      setStats(data);
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  }, []);

  // Upload file
  const uploadFile = useCallback(async (file: File, collectionId?: string, collectionName?: string, tags?: string[]) => {
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      if (collectionId) formData.append("collectionId", collectionId);
      if (collectionName) formData.append("collectionName", collectionName);
      if (tags?.length) formData.append("tags", tags.join(","));

      const res = await csrfFetch("/api/media-library/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        let message = "Error al subir archivo";
        try {
          const error = await res.json();
          message = error.error || error.message || message;
        } catch {
          // ignore json parse error
        }
        throw new Error(message);
      }

      const data = await res.json();
      toast.success("Archivo subido exitosamente");
      
      // Refresh files
      await fetchFiles(filters);
      await fetchStats();
      
      return data.media;
    } catch (error: any) {
      toast.error(error.message || "Error al subir archivo");
      throw error;
    } finally {
      setIsUploading(false);
    }
  }, [filters, fetchFiles, fetchStats]);

  // Update media
  const updateMedia = useCallback(async (mediaId: string, updates: {
    collectionId?: string;
    collectionName?: string;
    tags?: string[];
    isFavorite?: boolean;
  }) => {
    try {
      const res = await csrfFetch(`/api/media-library/${mediaId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });

      if (!res.ok) throw new Error("Error al actualizar");

      const data = await res.json();
      setFiles((prev) => prev.map((f) => (f.id === mediaId ? data.media : f)));
      toast.success("Archivo actualizado");
      
      return data.media;
    } catch (error) {
      toast.error("Error al actualizar archivo");
      throw error;
    }
  }, []);

  // Delete media
  const deleteMedia = useCallback(async (mediaId: string) => {
    try {
      const res = await csrfFetch(`/api/media-library/${mediaId}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Error al archivar");

      setFiles((prev) => prev.filter((f) => f.id !== mediaId));
      await fetchStats();
      toast.success("Archivo archivado");
    } catch (error) {
      toast.error("Error al archivar archivo");
      throw error;
    }
  }, [fetchStats]);

  // Create collection
  const createCollection = useCallback(async (name: string, description?: string, color?: string) => {
    try {
      const res = await csrfFetch("/api/media-library/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description, color }),
      });

      if (!res.ok) throw new Error("Error al crear colección");

      const data = await res.json();
      setCollections((prev) => [...prev, data.collection]);
      toast.success("Colección creada");
      
      return data.collection;
    } catch (error) {
      toast.error("Error al crear colección");
      throw error;
    }
  }, []);

  // Delete collection
  const deleteCollection = useCallback(async (collectionId: string) => {
    try {
      const res = await csrfFetch(`/api/media-library/collections/${collectionId}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Error al eliminar colección");

      setCollections((prev) => prev.filter((c) => c.id !== collectionId));
      toast.success("Colección eliminada");
    } catch (error) {
      toast.error("Error al eliminar colección");
      throw error;
    }
  }, []);

  // Toggle favorite
  const toggleFavorite = useCallback(async (mediaId: string, currentStatus: boolean) => {
    await updateMedia(mediaId, { isFavorite: !currentStatus });
  }, [updateMedia]);

  // Initial load
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([
        fetchFiles(filters),
        fetchCollections(),
        fetchStats(),
      ]);
      setIsLoading(false);
    };
    loadData();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Update filters
  const updateFilters = useCallback((newFilters: Partial<MediaFilters>) => {
    setFilters((prev) => {
      const updated = { ...prev, ...newFilters };
      fetchFiles(updated);
      return updated;
    });
  }, [fetchFiles]);

  return {
    files,
    collections,
    stats,
    isLoading,
    isUploading,
    filters,
    uploadFile,
    updateMedia,
    deleteMedia,
    createCollection,
    deleteCollection,
    toggleFavorite,
    updateFilters,
    refresh: () => {
      fetchFiles(filters);
      fetchCollections();
      fetchStats();
    },
  };
}
