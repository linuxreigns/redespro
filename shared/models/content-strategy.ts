import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { users } from "./auth";

/**
 * Content Strategy — Estrategia de contenido persistente
 * Define cómo, cuándo y qué contenido publicar para cada negocio
 */
export const contentStrategies = pgTable("content_strategies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  businessProfileId: varchar("business_profile_id"), // FK removed to avoid circular dependency

  // Pilares de estrategia (derivados del business profile pero optimizados)
  pillars: jsonb("pillars").notNull().$type<StrategyPillar[]>(),

  // Frecuencia de publicación sugerida
  postingFrequency: integer("posting_frequency"), // posts por semana

  // Mejores horarios para publicar
  bestPostingTimes: jsonb("best_posting_times").$type<BestPostingTimes>(),

  // Guías de tono y estilo
  toneGuidelines: text("tone_guidelines"),
  visualGuidelines: text("visual_guidelines"),

  // Estrategia de hashtags
  hashtagStrategy: jsonb("hashtag_strategy").$type<HashtagStrategy>(),

  // Estado de la estrategia
  status: varchar("status", { length: 20 }).default("draft"), // draft | active | archived

  // Versionado
  version: integer("version").default(1),
  previousVersionId: varchar("previous_version_id"), // referencia a versión anterior (sin FK para evitar circular)

  // Vigencia
  generatedAt: timestamp("generated_at").defaultNow(),
  expiresAt: timestamp("expires_at"), // cuándo revisar/actualizar estrategia

  // Metadata de generación
  generatedBy: varchar("generated_by", { length: 50 }), // "agent:strategist", "manual", etc.
  notes: text("notes"),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_content_strategies_user_id").on(table.userId),
  index("idx_content_strategies_business_id").on(table.businessProfileId),
  index("idx_content_strategies_status").on(table.status),
]);

// Tipos TypeScript
export interface StrategyPillar {
  id: string;
  name: string;
  description: string;
  targetPercentage: number; // 0-100
  contentTypes: string[]; // tipos de contenido recomendados (reel, carousel, story, etc.)
  topics: string[]; // temas específicos dentro del pilar
  examples: string[]; // ejemplos de posts
}

export interface BestPostingTimes {
  days: string[]; // ["lunes", "miércoles", "viernes"]
  hours: number[]; // [10, 14, 19] (horas en formato 24h)
  timezone: string; // "America/Panama", "America/Mexico_City", etc.
  reasoning?: string; // por qué estos horarios
}

export interface HashtagStrategy {
  brandedHashtags: string[]; // hashtags de marca (#MiNegocio)
  industryHashtags: string[]; // hashtags de industria (#Cafe, #Restaurante)
  locationHashtags: string[]; // hashtags de ubicación (#Panama, #CDMX)
  campaignHashtags?: string[]; // hashtags de campañas específicas
  maxPerPost: number; // máximo de hashtags por post
  strategy: "mixed" | "focused" | "minimal"; // estrategia de uso
}

export type ContentStrategy = typeof contentStrategies.$inferSelect;
export type InsertContentStrategy = typeof contentStrategies.$inferInsert;
