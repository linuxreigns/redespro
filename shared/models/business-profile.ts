import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { users } from "./auth";

/**
 * Business Profile — Memoria persistente del negocio
 * Almacena el contexto completo del negocio para que los agentes puedan trabajar
 */
export const businessProfiles = pgTable("business_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  
  // Información básica del negocio
  businessName: varchar("business_name", { length: 255 }).notNull(),
  businessType: varchar("business_type", { length: 100 }).notNull(),
  businessDescription: text("business_description"),
  
  // Ubicación
  city: varchar("city", { length: 100 }),
  country: varchar("country", { length: 100 }),
  
  // Audiencia y posicionamiento
  targetAudience: text("target_audience"),
  
  // Branding
  brandTone: varchar("brand_tone", { length: 50 }), // "cercano", "profesional", "inspirador", etc.
  
  // Pilares de contenido (JSON estructurado)
  contentPillars: jsonb("content_pillars").$type<ContentPillar[]>(),
  
  // Estilo visual preferido
  visualStyle: jsonb("visual_style").$type<VisualStyle>(),
  
  // Objetivos del negocio
  goals: jsonb("goals").$type<string[]>(),
  
  // Palabras excluidas (no usar en contenido)
  excludedWords: jsonb("excluded_words").$type<string[]>(),
  
  // Preferencias de contenido
  ctaPreference: varchar("cta_preference", { length: 50 }), // "whatsapp", "dm", "website", "agenda"
  whatsappNumber: varchar("whatsapp_number", { length: 20 }),
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_business_profiles_user_id").on(table.userId),
  index("idx_business_profiles_type").on(table.businessType),
]);

// Tipos TypeScript
export interface ContentPillar {
  id: string;
  name: string;
  description: string;
  percentage: number; // 0-100, cuánto contenido debe cubrir este pilar
  color?: string; // color para UI
}

export interface VisualStyle {
  primaryColors?: string[]; // colores principales de marca
  style: "minimalista" | "vibrante" | "profesional" | "artístico" | "bold" | "natural";
  avoidElements?: string[]; // elementos a evitar en imágenes
  preferredComposition?: string; // preferencias de composición
}

export type BusinessProfile = typeof businessProfiles.$inferSelect;
export type InsertBusinessProfile = typeof businessProfiles.$inferInsert;
