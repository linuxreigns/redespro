import { and, desc, eq } from "drizzle-orm";
import { db } from "../db";
import { socialConnections } from "../../shared/models/auth";

export interface ProfileContextData {
  businessType?: string;
  businessDescription?: string;
  targetAudience?: string;
  goals?: string[];
  brandTone?: string;
  ctaPreference?: string;
  productsServices?: string;
  differentiators?: string;
  keywords?: string;
  extraInstructions?: string;
}

interface SocialMetadata {
  pageContexts?: Record<string, ProfileContextData>;
}

export interface ActiveProfileContext {
  platform: "facebook" | "instagram";
  pageId: string;
  pageName: string;
  context: ProfileContextData;
}

export async function getActiveProfileContext(userId: string): Promise<ActiveProfileContext | null> {
  const [facebookConn] = await db
    .select()
    .from(socialConnections)
    .where(and(eq(socialConnections.userId, userId), eq(socialConnections.platform, "facebook")))
    .orderBy(desc(socialConnections.updatedAt))
    .limit(1);

  const [instagramConn] = await db
    .select()
    .from(socialConnections)
    .where(and(eq(socialConnections.userId, userId), eq(socialConnections.platform, "instagram")))
    .orderBy(desc(socialConnections.updatedAt))
    .limit(1);

  const activeConn = facebookConn || instagramConn;
  if (!activeConn?.pageId || !activeConn.pageName) return null;

  const metadata = (activeConn.metadata as SocialMetadata | null) || {};
  const context = metadata.pageContexts?.[activeConn.pageId] || {};

  return {
    platform: activeConn.platform,
    pageId: activeConn.pageId,
    pageName: activeConn.pageName,
    context,
  };
}

export function buildProfileContextText(active: ActiveProfileContext | null): string {
  if (!active) return "";
  const c = active.context;
  const lines: string[] = [];

  lines.push(`Perfil activo: ${active.pageName} (${active.platform})`);
  if (c.businessType) lines.push(`Tipo de negocio del perfil: ${c.businessType}`);
  if (c.targetAudience) lines.push(`Audiencia objetivo del perfil: ${c.targetAudience}`);
  if (c.businessDescription) lines.push(`Descripción del perfil: ${c.businessDescription}`);
  if (c.productsServices) lines.push(`Productos/servicios clave: ${c.productsServices}`);
  if (c.differentiators) lines.push(`Diferenciadores: ${c.differentiators}`);
  if (c.keywords) lines.push(`Palabras clave: ${c.keywords}`);
  if (c.brandTone) lines.push(`Tono preferido: ${c.brandTone}`);
  if (c.ctaPreference) lines.push(`CTA preferido: ${c.ctaPreference}`);
  if (Array.isArray(c.goals) && c.goals.length > 0) lines.push(`Objetivos del perfil: ${c.goals.join(", ")}`);
  if (c.extraInstructions) lines.push(`Instrucciones adicionales: ${c.extraInstructions}`);

  return lines.join("\n");
}
