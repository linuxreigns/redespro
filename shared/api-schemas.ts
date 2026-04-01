import { z } from "zod";

// Auth schemas
export const registerSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(1, "Contraseña requerida"),
});

// Post schemas
export const createPostSchema = z.object({
  platform: z.enum(["instagram", "facebook", "both"], {
    errorMap: () => ({ message: "Plataforma inválida. Usa: instagram, facebook o both" })
  }),
  content: z.string().min(1, "El contenido es requerido"),
  mediaUrls: z.array(z.string().url()).optional(),
  scheduledAt: z.string().datetime().optional(),
});

export const updatePostSchema = z.object({
  content: z.string().optional(),
  mediaUrls: z.array(z.string().url()).optional(),
  scheduledAt: z.string().datetime().nullable().optional(),
  status: z.enum(["draft", "scheduled", "published"]).optional(),
});

export const publishPostSchema = z.object({
  id: z.string().uuid("ID de post inválido"),
});

// Media schemas
export const saveMediaSchema = z.object({
  url: z.string().url("URL inválida"),
  name: z.string().min(1, "Nombre requerido"),
  type: z.string().min(1, "Tipo requerido"),
  size: z.number().positive().optional(),
});

// AI content generation schemas
export const generateContentSchema = z.object({
  businessType: z.string().min(1, "Tipo de negocio requerido"),
  businessDescription: z.string().min(1, "Descripción requerida"),
  objective: z.string().min(1, "Objetivo requerido"),
  tone: z.string().min(1, "Tono requerido"),
  industry: z.string().optional(),
  contentType: z.enum(["post", "story", "caption"], {
    errorMap: () => ({ message: "Tipo de contenido inválido" })
  }),
  includeHashtags: z.boolean().default(true),
  includeEmojis: z.boolean().default(true),
  fileNames: z.array(z.string()).optional(),
});

export const analyzeInsightsSchema = z.object({
  instagram: z.object({
    engagement: z.number(),
    reach: z.number(),
    impressions: z.number(),
    followers: z.number(),
  }).optional(),
  facebook: z.object({
    engagement: z.number(),
    reach: z.number(),
    impressions: z.number(),
    followers: z.number(),
  }).optional(),
  businessType: z.string().min(1, "Tipo de negocio requerido"),
  businessDescription: z.string().min(1, "Descripción requerida"),
  goals: z.string().optional(),
  city: z.string().optional(),
  objective: z.string().optional(),
}).refine((data) => data.instagram || data.facebook, {
  message: "Se requieren métricas de al menos una red social",
});

export const generateImageSchema = z.object({
  businessType: z.string().min(1, "Tipo de negocio requerido"),
  businessDescription: z.string().min(1, "Descripción requerida"),
  postContent: z.string().optional(),
  style: z.enum(["professional", "casual", "artistic", "minimalist"]).default("professional"),
  size: z.enum(["1024x1024", "1024x1792", "1792x1024"]).default("1024x1024"),
});

// Social media schemas
export const snapshotMetricsSchema = z.object({});

export const getHistorySchema = z.object({
  days: z.coerce.number().min(1).max(90).default(30),
});

// Upload schema (validated in middleware, but schema for documentation)
export const uploadSchema = z.object({
  file: z.object({
    name: z.string(),
    size: z.number(),
    mimetype: z.string(),
  }),
});

// Type exports
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type SaveMediaInput = z.infer<typeof saveMediaSchema>;
export type GenerateContentInput = z.infer<typeof generateContentSchema>;
export type AnalyzeInsightsInput = z.infer<typeof analyzeInsightsSchema>;
export type GenerateImageInput = z.infer<typeof generateImageSchema>;
export type GetHistoryInput = z.infer<typeof getHistorySchema>;
