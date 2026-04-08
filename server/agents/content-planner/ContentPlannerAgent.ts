import OpenAI from "openai";
import { strategyMemory, businessMemory } from "../../memory/index.js";
import type { StrategyPillar, BestPostingTimes, ContentStrategy } from "../../../shared/schema";

/**
 * Agent Content Planner — Agente responsable de generar ideas de contenido
 * 
 * Este agente convierte la estrategia en ideas concretas y accionables,
 * generando contenido alineado con los pilares y horarios óptimos.
 */

interface ContentIdea {
  id: string;
  pillarId: string;
  pillarName: string;
  title: string;
  description: string;
  contentType: "reel" | "carousel" | "image" | "story";
  caption: string;
  hashtags: string[];
  suggestedDay: string;
  suggestedHour: number;
  visualIdea: string;
  cta: string;
}

interface ContentPlanInput {
  userId: string;
  count?: number; // cantidad de ideas a generar (default: 10)
  pillarId?: string; // filtrar por pilar específico
  contentType?: "reel" | "carousel" | "image" | "story";
  weekStart?: string; // fecha de inicio de semana (ISO string)
  mode?: "standard" | "viral";
  profileContext?: string;
}

interface ContentPlanOutput {
  ideas: ContentIdea[];
  strategyId: string;
  generatedAt: string;
  weekStart: string;
  weekEnd: string;
}

function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY no está configurada");
  }
  return new OpenAI({ apiKey });
}

export class ContentPlannerAgent {
  private openai: OpenAI;

  constructor() {
    this.openai = getOpenAIClient();
  }

  /**
   * Genera ideas de contenido basadas en la estrategia
   */
  async generateContentPlan(input: ContentPlanInput): Promise<ContentPlanOutput> {
    const { userId, count = 10, pillarId, contentType, mode = "standard", profileContext } = input;

    // Obtener estrategia activa
    const strategy = await strategyMemory.getActiveStrategy(userId);
    if (!strategy) {
      throw new Error("No hay una estrategia activa para este usuario");
    }

    // Obtener perfil del negocio
    const profile = await businessMemory.getProfile(userId);
    if (!profile) {
      throw new Error("No hay un perfil de negocio registrado");
    }

    // Filtrar pilares si se especificó uno
    const pillarsToUse = pillarId
      ? strategy.pillars.filter((p) => p.id === pillarId)
      : strategy.pillars;

    // Determinar semana objetivo
    const weekStart = input.weekStart ? new Date(input.weekStart) : new Date();
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);

    // Generar ideas con IA
    const ideas = await this.generateIdeasWithAI({
      profile,
      strategy,
      pillars: pillarsToUse,
      count,
      contentType,
      mode,
      profileContext,
    });

    return {
      ideas,
      strategyId: strategy.id,
      generatedAt: new Date().toISOString(),
      weekStart: weekStart.toISOString(),
      weekEnd: weekEnd.toISOString(),
    };
  }

  /**
   * Genera ideas usando IA
   */
  private async generateIdeasWithAI(params: {
    profile: any;
    strategy: ContentStrategy;
    pillars: StrategyPillar[];
    count: number;
    contentType?: string;
    mode?: "standard" | "viral";
    profileContext?: string;
  }): Promise<ContentIdea[]> {
    const { profile, strategy, pillars, count, contentType, mode = "standard", profileContext } = params;

    const prompt = this.buildContentPlanPrompt(profile, strategy, pillars, count, contentType, mode, profileContext);

    const response = await this.openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 4000,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `Eres un Content Planner Agent senior para marcas en Latinoamérica.
Tu trabajo es generar ideas de contenido CONCRETAS y LISTAS PARA PRODUCIR.

Cada idea debe incluir:
- Título atractivo
- Descripción clara del contenido
- Caption completo (listo para publicar)
- Hashtags relevantes (máximo 12)
- Idea visual específica
- Call-to-action claro
- Día y hora óptimos para publicar

Estándar de calidad:
- Evita tono infantil, frases vacías y clichés de "motivación genérica".
- Redacta como marca profesional que vende con claridad.
- Cada caption debe tener: hook, valor concreto y CTA accionable.
- No inventes datos verificables (precios, promos, ubicaciones) si no están en el contexto.
`,
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.6,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("El agente no generó ideas válidas");
    }

    try {
      const parsed = JSON.parse(content) as RawContentPlanResponse;
      return this.validateAndNormalizeIdeas(parsed.ideas || [], strategy);
    } catch (error) {
      console.error("Error parsing content plan:", error);
      throw new Error("Error al procesar las ideas generadas");
    }
  }

  /**
   * Construye el prompt para generar contenido
   */
  private buildContentPlanPrompt(
    profile: any,
    strategy: ContentStrategy,
    pillars: StrategyPillar[],
    count: number,
    contentType?: string,
    mode: "standard" | "viral" = "standard",
    profileContext?: string
  ): string {
    const days = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
    const hours = strategy.bestPostingTimes?.hours || [10, 14, 19];

    return `Genera ${count} ideas de contenido para el siguiente negocio:

**DATOS DEL NEGOCIO:**
- Nombre: ${profile.businessName}
- Tipo: ${profile.businessType}
- Descripción: ${profile.businessDescription || "No especificada"}
- Ubicación: ${profile.city || "No especificada"}${profile.country ? `, ${profile.country}` : ""}
- Tono: ${profile.brandTone || "profesional"}

**ESTRATEGIA DE CONTENIDO:**
- Frecuencia: ${strategy.postingFrequency} posts/semana
- Mejores días: ${strategy.bestPostingTimes?.days?.join(", ") || "lunes a viernes"}
- Mejores horas: ${hours.map((h) => `${h}:00`).join(", ")}

**PILARES A UTILIZAR:**
${pillars.map((p, i) => `${i + 1}. **${p.name}** (${p.targetPercentage}%): ${p.description}`).join("\n")}

${contentType ? `**TIPO DE CONTENIDO REQUERIDO:** ${contentType}` : "**TIPOS DISPONIBLES:** reel, carousel, image, story"}
${profileContext ? `\n**CONTEXTO ADICIONAL DEL PERFIL ACTIVO:**\n${profileContext}` : ""}

**RESPUESTA REQUERIDA (JSON):**
{
  "ideas": [
    {
      "pillarId": "id_del_pilar",
      "pillarName": "Nombre del pilar",
      "title": "Título atractivo de la idea",
      "description": "Descripción de 2-3 oraciones",
      "contentType": "reel|carousel|image|story",
      "caption": "Caption COMPLETO listo para publicar (con emojis)",
      "hashtags": ["#hashtag1", "#hashtag2"],
      "suggestedDay": "lunes|martes|miércoles|jueves|viernes|sábado|domingo",
      "suggestedHour": 10,
      "visualIdea": "Descripción específica de qué mostrar en la imagen/video",
      "cta": "Llamado a la acción claro"
    }
  ]
}

**REGLAS IMPORTANTES:**
1. Distribuye las ideas proporcionalmente según el % de cada pilar
2. Usa los días y horas óptimas de la estrategia
3. El caption debe estar listo para publicar (no placeholders)
4. Incluye emojis naturales en el caption
5. Genera hashtags específicos de ${profile.city || "la ubicación"}
6. El visualIdea debe ser concreto y producible
7. Varía los tipos de contenido (no todos reels, no todos images)
${contentType ? `8. TODOS deben ser tipo ${contentType}` : "8. Varía entre reel, carousel, image, story"}
${mode === "viral" ? `9. Prioriza potencial viral: hooks fuertes en primeras líneas, disparadores de guardados/compartidos, ángulo controversial/curioso con valor real, CTA para comentar y compartir.` : ""}
${mode === "viral" ? "10. Incluye al menos 1 idea altamente compartible y 1 idea de autoridad por cada 5 ideas." : ""}
11. Redacción profesional: evita frases escolares y obvias.
12. Cada idea debe sonar específica para ${profile.businessName}, no para "cualquier negocio".

Genera SOLO el JSON, sin texto adicional.`;
  }

  /**
   * Valida y normaliza las ideas generadas
   */
  private validateAndNormalizeIdeas(
    rawIdeas: RawContentIdea[],
    strategy: ContentStrategy
  ): ContentIdea[] {
    const days = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
    const validContentTypes = ["reel", "carousel", "image", "story"];

    return rawIdeas
      .map((idea, index) => {
        // Validar datos requeridos
        if (!idea.title || !idea.description || !idea.caption) {
          return null;
        }

        // Validar/normalizar día
        const suggestedDay = (idea.suggestedDay && days.includes(idea.suggestedDay.toLowerCase()))
          ? idea.suggestedDay.toLowerCase()
          : (strategy.bestPostingTimes?.days?.[0] as string) || "lunes";

        // Validar/normalizar hora
        const suggestedHour =
          typeof idea.suggestedHour === "number" && idea.suggestedHour >= 0 && idea.suggestedHour <= 23
            ? idea.suggestedHour
            : (strategy.bestPostingTimes?.hours?.[0] as number) || 10;

        // Validar tipo de contenido
        const contentType = (idea.contentType && validContentTypes.includes(idea.contentType.toLowerCase()))
          ? (idea.contentType.toLowerCase() as ContentIdea["contentType"])
          : "image";

        // Generar ID único
        const id = `idea_${Date.now()}_${index}`;

        // Obtener pillarId si no existe
        const pillar = strategy.pillars.find((p: StrategyPillar) => p.name === idea.pillarName);
        const pillarId = idea.pillarId || pillar?.id || `pillar_${index % strategy.pillars.length}`;

        return {
          id,
          pillarId: pillarId || strategy.pillars[0].id,
          pillarName: idea.pillarName || strategy.pillars[0].name,
          title: idea.title,
          description: idea.description,
          contentType,
          caption: idea.caption,
          hashtags: idea.hashtags || [],
          suggestedDay,
          suggestedHour,
          visualIdea: idea.visualIdea || "Contenido visual relacionado con el tema",
          cta: idea.cta || "¡Comenta tu opinión!",
        };
      })
      .filter((idea): idea is ContentIdea => idea !== null);
  }

  /**
   * Genera ideas para llenar días vacíos en el calendario
   */
  async generateIdeasForEmptyDays(
    userId: string,
    emptyDays: Array<{ date: string; dayOfWeek: string }>
  ): Promise<ContentIdea[]> {
    const strategy = await strategyMemory.getActiveStrategy(userId);
    if (!strategy) {
      throw new Error("No hay estrategia activa");
    }

    const profile = await businessMemory.getProfile(userId);
    if (!profile) {
      throw new Error("No hay perfil de negocio");
    }

    const ideas: ContentIdea[] = [];

    for (const emptyDay of emptyDays) {
      const dayIdeas = await this.generateIdeasWithAI({
        profile,
        strategy,
        pillars: strategy.pillars,
        count: 1,
      });

      if (dayIdeas.length > 0) {
        const idea = dayIdeas[0];
        // Ajustar al día específico
        idea.suggestedDay = emptyDay.dayOfWeek.toLowerCase();
        ideas.push(idea);
      }
    }

    return ideas;
  }

  /**
   * Convierte una idea en un post listo para crear
   */
  async ideaToPost(
    idea: ContentIdea,
    scheduledDate: string
  ): Promise<{
    content: string;
    mediaUrls?: string[];
    scheduledAt: string;
    platform: "instagram" | "facebook" | "both";
    metadata: Record<string, any>;
  }> {
    return {
      content: idea.caption,
      scheduledAt: scheduledDate,
      platform: "both",
      metadata: {
        ideaId: idea.id,
        pillarId: idea.pillarId,
        pillarName: idea.pillarName,
        contentType: idea.contentType,
        visualIdea: idea.visualIdea,
        cta: idea.cta,
        hashtags: idea.hashtags,
        source: "agent:content-planner",
      },
    };
  }
}

// Tipos para la respuesta raw de la IA
interface RawContentIdea {
  pillarId?: string;
  pillarName: string;
  title: string;
  description: string;
  contentType?: string;
  caption: string;
  hashtags?: string[];
  suggestedDay?: string;
  suggestedHour?: number;
  visualIdea?: string;
  cta?: string;
}

interface RawContentPlanResponse {
  ideas: RawContentIdea[];
}

// Exportar tipos para uso externo
export type { ContentIdea, ContentPlanInput, ContentPlanOutput, RawContentIdea, RawContentPlanResponse };

// Singleton instance
export const contentPlannerAgent = new ContentPlannerAgent();
