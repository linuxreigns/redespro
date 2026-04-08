import { db } from "../db";
import { userMediaLibrary, mediaCollections, type MediaFilters, type MediaFileType } from "../../shared/models/media-library";
import { eq, and, desc, asc, sql, like, or, isNull } from "drizzle-orm";
import OpenAI from "openai";

/**
 * Media Library Service — Servicio de gestión de biblioteca de medios
 * 
 * Gestiona subida, organización y análisis de archivos multimedia.
 */

export class MediaLibraryService {
  private openai: OpenAI | null = null;

  constructor() {
    if (process.env.OPENAI_API_KEY) {
      this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    }
  }

  /**
   * Registra un nuevo archivo en la biblioteca
   */
  async addMedia(media: {
    userId: string;
    fileName: string;
    originalName: string;
    fileUrl: string;
    thumbnailUrl?: string;
    fileType: string;
    fileSize: number;
    mimeType: string;
    width?: number;
    height?: number;
    duration?: number;
    collectionId?: string;
    collectionName?: string;
    tags?: string[];
    source?: string;
    sourceUrl?: string;
  }): Promise<any> {
    const [newMedia] = await db
      .insert(userMediaLibrary)
      .values({
        userId: media.userId,
        fileName: media.fileName,
        originalName: media.originalName,
        fileUrl: media.fileUrl,
        thumbnailUrl: media.thumbnailUrl,
        fileType: media.fileType,
        fileSize: media.fileSize,
        mimeType: media.mimeType,
        width: media.width,
        height: media.height,
        duration: media.duration,
        collectionId: media.collectionId,
        collectionName: media.collectionName,
        tags: media.tags || [],
        source: media.source || "upload",
        sourceUrl: media.sourceUrl,
      })
      .returning();

    return newMedia;
  }

  /**
   * Obtiene archivos de un usuario con filtros
   */
  async getMediaFiles(userId: string, filters?: MediaFilters): Promise<any[]> {
    const {
      fileType,
      collectionId,
      tags,
      isFavorite,
      isArchived = false,
      searchQuery,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = filters || {};

    // Construir condiciones WHERE
    const conditions = [eq(userMediaLibrary.userId, userId)];

    if (!isArchived) {
      conditions.push(
        or(
          eq(userMediaLibrary.isArchived, false),
          isNull(userMediaLibrary.isArchived)
        )!
      );
    }

    if (fileType) {
      if (fileType === "image") {
        conditions.push(like(userMediaLibrary.mimeType, "image/%"));
      } else if (fileType === "video") {
        conditions.push(like(userMediaLibrary.mimeType, "video/%"));
      } else if (fileType === "gif") {
        conditions.push(eq(userMediaLibrary.mimeType, "image/gif"));
      }
    }

    if (collectionId) {
      conditions.push(eq(userMediaLibrary.collectionId, collectionId));
    }

    if (isFavorite !== undefined) {
      if (isFavorite) {
        conditions.push(eq(userMediaLibrary.isFavorite, true));
      } else {
        conditions.push(
          or(
            eq(userMediaLibrary.isFavorite, false),
            isNull(userMediaLibrary.isFavorite)
          )!
        );
      }
    }

    if (tags && tags.length > 0) {
      // Buscar archivos que tengan al menos uno de los tags
      const tagConditions = tags.map(tag => 
        sql`${userMediaLibrary.tags} @> ${JSON.stringify([tag])}::jsonb`
      );
      const tagsCondition = or(...tagConditions);
      if (tagsCondition) {
        conditions.push(tagsCondition);
      }
    }

    if (searchQuery) {
      const searchCondition = or(
        like(userMediaLibrary.fileName, `%${searchQuery}%`),
        like(userMediaLibrary.originalName, `%${searchQuery}%`),
        like(userMediaLibrary.aiDescription, `%${searchQuery}%`)
      );

      if (searchCondition) {
        conditions.push(searchCondition);
      }
    }

    // Ordenamiento
    const sortColumns = {
      createdAt: userMediaLibrary.createdAt,
      fileName: userMediaLibrary.fileName,
      fileSize: userMediaLibrary.fileSize,
      usageCount: userMediaLibrary.usageCount,
    } as const;

    const sortColumn = sortColumns[sortBy];
    const orderBy = sortOrder === "asc" 
      ? asc(sortColumn)
      : desc(sortColumn);

    const results = await db
      .select()
      .from(userMediaLibrary)
      .where(and(...conditions))
      .orderBy(orderBy)
      .limit(100);

    return results;
  }

  /**
   * Obtiene un archivo por ID
   */
  async getMediaById(mediaId: string, userId: string): Promise<any | null> {
    const [media] = await db
      .select()
      .from(userMediaLibrary)
      .where(
        and(
          eq(userMediaLibrary.id, mediaId),
          eq(userMediaLibrary.userId, userId)
        )
      )
      .limit(1);

    return media || null;
  }

  /**
   * Actualiza metadata de un archivo
   */
  async updateMedia(
    mediaId: string,
    userId: string,
    updates: {
      collectionId?: string;
      collectionName?: string;
      tags?: string[];
      isFavorite?: boolean;
      isArchived?: boolean;
      aiDescription?: string;
      aiTags?: string[];
      aiColors?: string[];
      aiObjects?: string[];
    }
  ): Promise<any | null> {
    const [updated] = await db
      .update(userMediaLibrary)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(userMediaLibrary.id, mediaId),
          eq(userMediaLibrary.userId, userId)
        )
      )
      .returning();

    return updated || null;
  }

  /**
   * Incrementa contador de uso
   */
  async incrementUsage(mediaId: string): Promise<void> {
    await db
      .update(userMediaLibrary)
      .set({
        usageCount: sql`${userMediaLibrary.usageCount} + 1`,
        lastUsedAt: new Date(),
      })
      .where(eq(userMediaLibrary.id, mediaId));
  }

  /**
   * Elimina un archivo (soft delete - archivar)
   */
  async deleteMedia(mediaId: string, userId: string): Promise<void> {
    await db
      .update(userMediaLibrary)
      .set({
        isArchived: true,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(userMediaLibrary.id, mediaId),
          eq(userMediaLibrary.userId, userId)
        )
      );
  }

  /**
   * Analiza imagen con IA para generar descripción y tags
   */
  async analyzeImageWithAI(imageUrl: string): Promise<{
    description?: string;
    tags?: string[];
    colors?: string[];
    objects?: string[];
  } | null> {
    if (!this.openai) {
      return null;
    }

    try {
      // Usar GPT-4 Vision para analizar la imagen
      const response = await this.openai.chat.completions.create({
        model: "gpt-4o-mini",
        max_tokens: 500,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Analiza esta imagen y proporciona: 1) Una descripción breve en español, 2) 5-10 tags relevantes, 3) Colores dominantes, 4) Objetos principales detectados. Responde SOLO en formato JSON: {\"description\": \"...\", \"tags\": [], \"colors\": [], \"objects\": []}",
              },
              {
                type: "image_url",
                image_url: { url: imageUrl },
              },
            ],
          },
        ],
      });

      const content = response.choices[0]?.message?.content;
      if (!content) return null;

      // Extraer JSON de la respuesta
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) return null;

      const analysis = JSON.parse(jsonMatch[0]);
      return {
        description: analysis.description,
        tags: analysis.tags || [],
        colors: analysis.colors || [],
        objects: analysis.objects || [],
      };
    } catch (error) {
      console.error("[MediaLibraryService] Error analyzing image with AI:", error);
      return null;
    }
  }

  /**
   * Obtiene colecciones de un usuario
   */
  async getCollections(userId: string): Promise<any[]> {
    const collections = await db
      .select()
      .from(mediaCollections)
      .where(eq(mediaCollections.userId, userId))
      .orderBy(mediaCollections.name);

    // Actualizar contador de archivos para cada colección
    const collectionsWithCount = await Promise.all(
      collections.map(async (collection) => {
        const [{ count }] = await db
          .select({ count: sql<number>`count(*)` })
          .from(userMediaLibrary)
          .where(
            and(
              eq(userMediaLibrary.collectionId, collection.id),
              eq(userMediaLibrary.isArchived, false)
            )
          );

        return {
          ...collection,
          fileCount: count,
        };
      })
    );

    return collectionsWithCount;
  }

  /**
   * Crea una nueva colección
   */
  async createCollection(
    userId: string,
    name: string,
    description?: string,
    color?: string
  ): Promise<any> {
    const [collection] = await db
      .insert(mediaCollections)
      .values({
        userId,
        name,
        description,
        color,
      })
      .returning();

    return collection;
  }

  /**
   * Actualiza una colección
   */
  async updateCollection(
    collectionId: string,
    userId: string,
    updates: {
      name?: string;
      description?: string;
      coverImageId?: string;
      color?: string;
    }
  ): Promise<any | null> {
    const [updated] = await db
      .update(mediaCollections)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(mediaCollections.id, collectionId),
          eq(mediaCollections.userId, userId)
        )
      )
      .returning();

    return updated || null;
  }

  /**
   * Elimina una colección
   */
  async deleteCollection(collectionId: string, userId: string): Promise<void> {
    // Primero desasociar todos los archivos de la colección
    await db
      .update(userMediaLibrary)
      .set({ collectionId: null, collectionName: null })
      .where(
        and(
          eq(userMediaLibrary.collectionId, collectionId),
          eq(userMediaLibrary.userId, userId)
        )
      );

    // Luego eliminar la colección
    await db
      .delete(mediaCollections)
      .where(
        and(
          eq(mediaCollections.id, collectionId),
          eq(mediaCollections.userId, userId)
        )
      );
  }

  /**
   * Obtiene estadísticas de uso de media
   */
  async getMediaStats(userId: string): Promise<{
    totalFiles: number;
    totalSize: number;
    imageCount: number;
    videoCount: number;
    favoriteCount: number;
    collectionCount: number;
  }> {
    const [{ totalFiles, totalSize, imageCount, videoCount, favoriteCount }] = await db
      .select({
        totalFiles: sql<number>`count(*)`,
        totalSize: sql<number>`coalesce(sum(${userMediaLibrary.fileSize}), 0)`,
        imageCount: sql<number>`count(*) filter (where ${userMediaLibrary.mimeType} like 'image/%' and ${userMediaLibrary.mimeType} != 'image/gif')`,
        videoCount: sql<number>`count(*) filter (where ${userMediaLibrary.mimeType} like 'video/%')`,
        favoriteCount: sql<number>`count(*) filter (where ${userMediaLibrary.isFavorite} = true)`,
      })
      .from(userMediaLibrary)
      .where(
        and(
          eq(userMediaLibrary.userId, userId),
          eq(userMediaLibrary.isArchived, false)
        )
      );

    const [{ count: collectionCount }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(mediaCollections)
      .where(eq(mediaCollections.userId, userId));

    return {
      totalFiles: totalFiles || 0,
      totalSize: totalSize || 0,
      imageCount: imageCount || 0,
      videoCount: videoCount || 0,
      favoriteCount: favoriteCount || 0,
      collectionCount: collectionCount || 0,
    };
  }
}

// Singleton instance
export const mediaLibraryService = new MediaLibraryService();
