import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { users } from "./auth";

/**
 * Agent Learnings — Aprendizaje de los agentes basado en resultados
 * Almacena qué funcionó, qué no, y por qué para optimizar futuras recomendaciones
 */
export const agentLearnings = pgTable("agent_learnings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),

  // Referencia al post que generó este aprendizaje (sin FK para evitar circular)
  postId: varchar("post_id"),

  // Referencia a la estrategia usada (sin FK para evitar circular)
  strategyId: varchar("strategy_id"),

  // Qué pilar de contenido representa
  pillar: varchar("pillar", { length: 100 }),

  // Tipo de contenido
  contentType: varchar("content_type", { length: 50 }), // "reel", "carousel", "image", "story"

  // Plataforma donde se publicó
  platform: varchar("platform", { length: 20 }), // "instagram", "facebook", "both"

  // Puntuación de rendimiento (0-100)
  performanceScore: integer("performance_score"),

  // Métricas reales del post
  metrics: jsonb("metrics").$type<PostMetrics>(),

  // Aprendizajes extraídos
  learnings: jsonb("learnings").$type<LearningItem[]>(),

  // ¿Se aplicó este aprendizaje en contenido futuro?
  appliedAt: timestamp("applied_at"),
  appliedToPostIds: jsonb("applied_to_post_ids").$type<string[]>(),

  // Metadata
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_agent_learnings_user_id").on(table.userId),
  index("idx_agent_learnings_post_id").on(table.postId),
  index("idx_agent_learnings_strategy_id").on(table.strategyId),
  index("idx_agent_learnings_pillar").on(table.pillar),
  index("idx_agent_learnings_performance").on(table.performanceScore),
]);

// Tipos TypeScript
export interface PostMetrics {
  // Métricas básicas
  reach?: number;
  impressions?: number;
  engagement?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  saves?: number;

  // Métricas específicas de Instagram
  profileVisits?: number;
  websiteClicks?: number;
  follows?: number;

  // Métricas de video (si aplica)
  plays?: number;
  avgWatchTime?: number;
  completionRate?: number;

  // Hora y fecha de publicación
  publishedAt: string;
  dayOfWeek: string;
  hourOfDay: number;
}

export interface LearningItem {
  type: "success" | "improvement" | "insight" | "warning";
  category: "content" | "timing" | "format" | "hashtag" | "caption" | "visual";
  title: string;
  description: string;
  impact: "high" | "medium" | "low";
  recommendation: string;
  data?: Record<string, any>; // datos que respaldan el aprendizaje
}

export type AgentLearning = typeof agentLearnings.$inferSelect;
export type InsertAgentLearning = typeof agentLearnings.$inferInsert;
