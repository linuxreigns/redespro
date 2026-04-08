import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { users } from "./auth";
import { contentStrategies } from "./content-strategy";

/**
 * Optimizations — Tracking de optimizaciones aplicadas a estrategias
 * Almacena cuándo y qué se optimizó para seguimiento histórico
 */
export const optimizations = pgTable("optimizations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  strategyId: varchar("strategy_id").references(() => contentStrategies.id, { onDelete: "cascade" }),

  // Score antes y después de la optimización (0-100)
  scoreBefore: integer("score_before"),
  scoreAfter: integer("score_after"),

  // Qué se optimizó
  changesApplied: jsonb("changes_applied").$type<{
    type: string;
    description: string;
    impact: "high" | "medium" | "low";
    applied: boolean;
  }[]>(),

  // Resumen del reporte de optimización
  summary: text("summary"),

  // Metadata
  appliedAt: timestamp("applied_at").defaultNow(),
  metadata: jsonb("metadata").$type<{
    daysAnalyzed?: number;
    recommendationsCount?: number;
    quickWinsCount?: number;
    [key: string]: string | number | boolean | null | undefined;
  }>(),
}, (table) => [
  index("idx_optimizations_user_id").on(table.userId),
  index("idx_optimizations_strategy_id").on(table.strategyId),
  index("idx_optimizations_applied_at").on(table.appliedAt),
]);

// Tipos TypeScript
export type Optimization = typeof optimizations.$inferSelect;
export type InsertOptimization = typeof optimizations.$inferInsert;
