import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgTable, text, timestamp, varchar, boolean } from "drizzle-orm/pg-core";
import { users } from "./auth";

/**
 * User Media Library — Biblioteca de medios de usuarios
 * Almacena todos los archivos multimedia subidos por los usuarios
 */
export const userMediaLibrary = pgTable("user_media_library", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  
  // Información del archivo
  fileName: varchar("file_name", { length: 255 }).notNull(),
  originalName: varchar("original_name", { length: 255 }), // nombre original al subir
  fileUrl: varchar("file_url").notNull(), // URL completa del archivo
  thumbnailUrl: varchar("thumbnail_url"), // URL de miniatura (si aplica)
  
  // Tipo y tamaño
  fileType: varchar("file_type", { length: 50 }).notNull(), // image/jpeg, video/mp4, etc.
  fileSize: integer("file_size").notNull(), // en bytes
  mimeType: varchar("mime_type", { length: 100 }).notNull(),
  
  // Dimensiones (para imágenes/videos)
  width: integer("width"),
  height: integer("height"),
  duration: integer("duration"), // duración en segundos (para videos)
  
  // Organización
  collectionId: varchar("collection_id"), // referencia a colección (sin FK para evitar circular)
  collectionName: varchar("collection_name", { length: 100 }), // nombre de colección/folder
  tags: jsonb("tags").$type<string[]>(), // tags para búsqueda
  
  // Metadata de IA
  aiDescription: text("ai_description"), // descripción generada por IA
  aiTags: jsonb("ai_tags").$type<string[]>(), // tags generados por IA
  aiColors: jsonb("ai_colors").$type<string[]>(), // colores dominantes
  aiObjects: jsonb("ai_objects").$type<string[]>(), // objetos detectados
  
  // Uso del archivo
  usageCount: integer("usage_count").default(0), // cuántas veces se ha usado en posts
  lastUsedAt: timestamp("last_used_at"),
  
  // Estado
  isPublic: boolean("is_public").default(false), // visible para otros usuarios (futuro)
  isFavorite: boolean("is_favorite").default(false),
  isArchived: boolean("is_archived").default(false),
  
  // Fuente del archivo
  source: varchar("source", { length: 50 }).default("upload"), // upload, url, ai_generated
  sourceUrl: varchar("source_url"), // URL original si fue importado
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_user_media_user_id").on(table.userId),
  index("idx_user_media_collection").on(table.collectionId),
  index("idx_user_media_file_type").on(table.fileType),
  index("idx_user_media_tags").on(table.tags),
  index("idx_user_media_created_at").on(table.createdAt),
  index("idx_user_media_favorite").on(table.isFavorite),
]);

/**
 * Media Collections — Colecciones de medios (folders)
 */
export const mediaCollections = pgTable("media_collections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  coverImageId: varchar("cover_image_id"), // ID de la imagen de portada
  
  // Contador de archivos
  fileCount: integer("file_count").default(0),
  
  // Colores y estilo
  color: varchar("color", { length: 20 }), // color del folder
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_media_collections_user_id").on(table.userId),
  index("idx_media_collections_name").on(table.name),
]);

// Tipos TypeScript
export type UserMediaLibrary = typeof userMediaLibrary.$inferSelect;
export type InsertUserMediaLibrary = typeof userMediaLibrary.$inferInsert;

export type MediaCollection = typeof mediaCollections.$inferSelect;
export type InsertMediaCollection = typeof mediaCollections.$inferInsert;

// Tipos para filtros de búsqueda
export type MediaFileType = "image" | "video" | "gif" | "other";

export interface MediaFilters {
  fileType?: MediaFileType;
  collectionId?: string;
  tags?: string[];
  isFavorite?: boolean;
  isArchived?: boolean;
  searchQuery?: string;
  sortBy?: "createdAt" | "fileName" | "fileSize" | "usageCount";
  sortOrder?: "asc" | "desc";
}
