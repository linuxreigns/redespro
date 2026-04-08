import OpenAI from "openai";
import { businessMemory, strategyMemory } from "../../memory/index.js";
import type {
  ContentPillar,
  VisualStyle,
  StrategyPillar,
  BestPostingTimes,
  HashtagStrategy,
} from "@/shared/schema";

/**
 * Agent Strategist — Agente responsable de definir la estrategia de contenido
 * 
 * Este agente analiza el perfil del negocio y genera:
 * - Pilares de contenido estratégicos
 * - Frecuencia de publicación óptima
 * - Mejores horarios para publicar
 * - Guías de tono y estilo
 * - Estrategia de hashtags
 */

interface StrategistInput {
  userId: string;
  businessName: string;
  businessType: string;
  businessDescription: string;
  city: string;
  country?: string;
  targetAudience?: string;
  brandTone?: string;
  goals?: string[];
  profileContext?: string;
  notesOverride?: string;
  existingContentPillars?: ContentPillar[];
  visualStyle?: VisualStyle;
}

interface StrategistOutput {
  strategyId: string;
  pillars: StrategyPillar[];
  postingFrequency: number;
  bestPostingTimes: BestPostingTimes;
  toneGuidelines: string;
  visualGuidelines: string;
  hashtagStrategy: HashtagStrategy;
  summary: string;
}

function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY no está configurada. Configura tu API key en las variables de entorno."
    );
  }
  return new OpenAI({ apiKey });
}

export class StrategistAgent {
  private openai: OpenAI;

  constructor() {
    this.openai = getOpenAIClient();
  }

  /**
   * Genera una estrategia completa de contenido para un negocio
   */
  async generateStrategy(input: StrategistInput): Promise<StrategistOutput> {
    const {
      userId,
      businessName,
      businessType,
      businessDescription,
      city,
      country,
      targetAudience,
      brandTone,
      goals,
      profileContext,
      notesOverride,
    } = input;

    // Prompt para el agente estratega
    const prompt = this.buildStrategyPrompt(input);

    const response = await this.openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 4000,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `Eres un Strategist Agent senior de growth marketing para marcas en Latinoamérica.
Tu trabajo es analizar el perfil de un negocio y generar una estrategia de contenido completa, accionable y específica.

Debes generar:
1. Pilares de contenido (3-5 pilares principales con porcentajes que sumen 100%)
2. Frecuencia de publicación semanal recomendada
3. Mejores horarios para publicar (basado en la audiencia del negocio)
4. Guías de tono y estilo
5. Estrategia de hashtags específica para la ubicación

Sé específico, evita generalidades. Cada recomendación debe estar basada en los datos del negocio.`,
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("El agente no generó una estrategia válida");
    }

    const strategy = this.parseStrategyResponse(content);
    const validatedStrategy = this.validateStrategy(strategy);

    try {
      // Guardar el perfil de negocio si no existe
      await businessMemory.upsertProfile(userId, {
        businessName,
        businessType,
        businessDescription,
        city,
        country,
        targetAudience,
        brandTone,
        goals,
      });

      // Obtener el ID del perfil para vincularlo
      const profile = await businessMemory.getProfile(userId);

      // Crear la estrategia en la base de datos
      const createdStrategy = await strategyMemory.createStrategy(userId, {
        pillars: validatedStrategy.pillars,
        postingFrequency: validatedStrategy.postingFrequency,
        bestPostingTimes: validatedStrategy.bestPostingTimes,
        toneGuidelines: validatedStrategy.toneGuidelines,
        visualGuidelines: validatedStrategy.visualGuidelines,
        hashtagStrategy: validatedStrategy.hashtagStrategy,
        businessProfileId: profile?.id,
        notes: notesOverride || `Estrategia generada automáticamente para ${businessName}`,
      });

      // Activar la estrategia
      await strategyMemory.activateStrategy(createdStrategy.id, userId);

      return {
        strategyId: createdStrategy.id,
        ...validatedStrategy,
      };
    } catch (error) {
      console.error("Error saving strategy:", error);
      const reason = error instanceof Error ? error.message : "Error desconocido";
      throw new Error(`Error al guardar la estrategia generada: ${reason}`);
    }
  }

  /**
   * Construye el prompt para el agente
   */
  private buildStrategyPrompt(input: StrategistInput): string {
    const {
      businessName,
      businessType,
      businessDescription,
      city,
      country,
      targetAudience,
      brandTone,
      goals,
      profileContext,
    } = input;

    return `Analiza el siguiente negocio y genera una estrategia de contenido completa:

**DATOS DEL NEGOCIO:**
- Nombre: ${businessName}
- Tipo: ${this.describeBusinessType(businessType)}
- Descripción: ${businessDescription}
- Ubicación: ${city}${country ? `, ${country}` : ""}
${targetAudience ? `- Audiencia objetivo: ${targetAudience}` : ""}
${brandTone ? `- Tono de marca: ${brandTone}` : ""}
${goals && goals.length > 0 ? `- Objetivos: ${goals.join(", ")}` : ""}
${profileContext ? `\n**CONTEXTO ADICIONAL DEL PERFIL ACTIVO:**\n${profileContext}` : ""}

**RESPUESTA REQUERIDA (JSON):**
{
  "pillars": [
    {
      "id": "pillar_1",
      "name": "Nombre del pilar",
      "description": "Descripción detallada",
      "targetPercentage": 30,
      "contentTypes": ["reel", "carousel", "story"],
      "topics": ["tema 1", "tema 2"],
      "examples": ["ejemplo de post concreto"]
    }
    // 3-5 pilares en total
  ],
  "postingFrequency": 5,
  "bestPostingTimes": {
    "days": ["lunes", "miércoles", "viernes"],
    "hours": [10, 14, 19],
    "timezone": "America/Panama",
    "reasoning": "Explicación de por qué estos horarios"
  },
  "toneGuidelines": "Guías específicas de cómo escribir el contenido",
  "visualGuidelines": "Guías específicas para el estilo visual",
  "hashtagStrategy": {
    "brandedHashtags": ["#Marca"],
    "industryHashtags": ["#Industria"],
    "locationHashtags": ["#Ciudad", "#Pais"],
    "maxPerPost": 12,
    "strategy": "mixed"
  },
  "summary": "Resumen ejecutivo de la estrategia en 2-3 oraciones"
}

**REGLAS IMPORTANTES:**
1. Los pilares deben sumar 100% en targetPercentage
2. Genera 3-5 pilares específicos para ESTE tipo de negocio
3. Los horarios deben ser relevantes para la audiencia en ${city}${country ? `, ${country}` : ""}
4. Los hashtags de ubicación deben ser específicos de ${city}
5. Los ejemplos de posts deben ser concretos y listos para usar
6. El tono debe alinearse con "${brandTone || "cercano y profesional"}"
7. Considera los objetivos: ${goals?.join(", ") || "crecimiento y engagement"}
8. Evita recomendaciones genéricas: la estrategia debe ser vendible a un cliente profesional.

Genera SOLO el JSON, sin texto adicional.`;
  }

  /**
   * Describe el tipo de negocio en términos de marketing
   */
  private describeBusinessType(type: string): string {
    const descriptions: Record<string, string> = {
      cafeteria: "Cafetería / Restaurante de café",
      restaurante: "Restaurante / Comida",
      tienda_ropa: "Tienda de ropa / Moda",
      gimnasio: "Gimnasio / Fitness",
      salon_belleza: "Salón de belleza / Estética",
      tienda_mascotas: "Tienda de mascotas / Pet shop",
      consultorio: "Consultorio médico / Salud",
      academia: "Academia / Educación",
      tienda_regalos: "Tienda de regalos / Souvenirs",
      panaderia: "Panadería / Repostería",
      estudio_fotografia: "Estudio de fotografía",
      taller_mecanico: "Taller mecánico / Automotriz",
      inmobiliaria: "Inmobiliaria / Bienes raíces",
      estudio_yoga: "Estudio de yoga / Bienestar",
      tienda_decoracion: "Tienda de decoración / Hogar",
      joyeria: "Joyería / Accesorios",
      libreria: "Librería / Papelería",
      floristeria: "Floristería / Flores",
      lavanderia: "Lavandería / Limpieza",
      supermercado: "Supermercado / Tienda de conveniencia",
    };

    return descriptions[type] || `Negocio de ${type.replace(/_/g, " ")}`;
  }

  /**
   * Valida y normaliza la estrategia recibida de la IA
   */
  private validateStrategy(raw: RawStrategyResponse): Omit<StrategistOutput, "strategyId"> {
    const pillars = this.normalizePillars(raw.pillars);

    // Validar horarios
    const timezone = this.getTimezone(raw.bestPostingTimes?.timezone);
    const bestPostingTimes: BestPostingTimes = {
      days: raw.bestPostingTimes?.days || ["lunes", "miércoles", "viernes"],
      hours: raw.bestPostingTimes?.hours || [10, 14, 19],
      timezone,
      reasoning: raw.bestPostingTimes?.reasoning || "Horarios óptimos basados en la audiencia objetivo",
    };

    // Estrategia de hashtags por defecto
    const hashtagStrategy: HashtagStrategy = raw.hashtagStrategy || {
      brandedHashtags: [],
      industryHashtags: ["#Negocio", "#Emprendimiento"],
      locationHashtags: [],
      maxPerPost: 10,
      strategy: "mixed",
    };

    return {
      pillars,
      postingFrequency: raw.postingFrequency || 5,
      bestPostingTimes,
      toneGuidelines: raw.toneGuidelines || "Mantén un tono cercano y profesional",
      visualGuidelines: raw.visualGuidelines || "Usa imágenes de alta calidad y consistentes",
      hashtagStrategy,
      summary: raw.summary || "Estrategia de contenido generada exitosamente",
    };
  }

  /**
   * Parsea respuesta JSON del modelo tolerando variaciones comunes
   */
  private parseStrategyResponse(content: string): RawStrategyResponse {
    const trimmed = content.trim();
    const withoutCodeFence = trimmed
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    const firstBrace = withoutCodeFence.indexOf("{");
    const lastBrace = withoutCodeFence.lastIndexOf("}");
    const jsonCandidate =
      firstBrace >= 0 && lastBrace > firstBrace
        ? withoutCodeFence.slice(firstBrace, lastBrace + 1)
        : withoutCodeFence;

    try {
      return JSON.parse(jsonCandidate) as RawStrategyResponse;
    } catch (error) {
      console.error("Error parsing strategy response:", error);
      throw new Error("La IA devolvió una respuesta inválida para la estrategia");
    }
  }

  private normalizePillars(rawPillars: RawStrategyResponse["pillars"]): StrategyPillar[] {
    if (!Array.isArray(rawPillars) || rawPillars.length === 0) {
      throw new Error("La respuesta de la IA no incluyó pilares de contenido");
    }

    const cleaned = rawPillars
      .filter((pillar): pillar is NonNullable<typeof pillar> => !!pillar)
      .map((pillar, index) => {
        const parsedPercentage = Number(pillar.targetPercentage);
        const targetPercentage = Number.isFinite(parsedPercentage) && parsedPercentage > 0 ? parsedPercentage : 0;
        return {
          id: pillar.id || `pillar_${index + 1}`,
          name: (pillar.name || `Pilar ${index + 1}`).trim(),
          description: (pillar.description || "Pilar estratégico de contenido").trim(),
          targetPercentage,
          contentTypes: Array.isArray(pillar.contentTypes) && pillar.contentTypes.length > 0 ? pillar.contentTypes : ["post"],
          topics: Array.isArray(pillar.topics) ? pillar.topics : [],
          examples: Array.isArray(pillar.examples) ? pillar.examples : [],
        };
      })
      .filter((pillar) => pillar.name.length > 0);

    const fallbackPillars = [
      {
        id: "pillar_fallback_1",
        name: "Contenido educativo",
        description: "Publicaciones que enseñan y aportan valor práctico a la audiencia.",
        targetPercentage: 34,
        contentTypes: ["reel", "carousel", "post"],
        topics: [],
        examples: [],
      },
      {
        id: "pillar_fallback_2",
        name: "Contenido de confianza",
        description: "Resultados, testimonios y evidencia para reforzar credibilidad.",
        targetPercentage: 33,
        contentTypes: ["post", "story"],
        topics: [],
        examples: [],
      },
      {
        id: "pillar_fallback_3",
        name: "Contenido de conversión",
        description: "Llamados a la acción y ofertas para generar mensajes o ventas.",
        targetPercentage: 33,
        contentTypes: ["story", "reel", "post"],
        topics: [],
        examples: [],
      },
    ];

    const withMinimumPillars = [...cleaned];
    for (let i = 0; withMinimumPillars.length < 3; i += 1) {
      withMinimumPillars.push(fallbackPillars[i]);
    }

    const total = withMinimumPillars.reduce((sum, pillar) => sum + pillar.targetPercentage, 0);
    const normalized = withMinimumPillars.map((pillar) => ({
      ...pillar,
      targetPercentage: total > 0 ? Math.round((pillar.targetPercentage / total) * 100) : Math.round(100 / withMinimumPillars.length),
    }));

    const normalizedTotal = normalized.reduce((sum, pillar) => sum + pillar.targetPercentage, 0);
    if (normalizedTotal !== 100 && normalized.length > 0) {
      normalized[0].targetPercentage += 100 - normalizedTotal;
    }

    return normalized;
  }

  /**
   * Obtiene el timezone correcto basado en la ubicación
   */
  private getTimezone(provided?: string): string {
    if (provided) {
      return provided;
    }
    // Timezones comunes en Latinoamérica
    return "America/Panama"; // Default
  }

  /**
   * Obtiene la estrategia activa de un usuario
   */
  async getActiveStrategy(userId: string): Promise<StrategistOutput | null> {
    const strategy = await strategyMemory.getActiveStrategy(userId);
    if (!strategy) {
      return null;
    }

    return {
      strategyId: strategy.id,
      pillars: strategy.pillars,
      postingFrequency: strategy.postingFrequency || 5,
      bestPostingTimes: strategy.bestPostingTimes as BestPostingTimes,
      toneGuidelines: strategy.toneGuidelines || "",
      visualGuidelines: strategy.visualGuidelines || "",
      hashtagStrategy: strategy.hashtagStrategy as HashtagStrategy,
      summary: "",
    };
  }

  /**
   * Regenera la estrategia (para actualizaciones)
   */
  async regenerateStrategy(
    userId: string,
    existingStrategyId: string,
    updates?: Partial<StrategistInput>
  ): Promise<StrategistOutput> {
    const existingStrategy = await strategyMemory.getStrategyById(existingStrategyId);
    if (!existingStrategy) {
      throw new Error("Estrategia no encontrada");
    }

    const profile = await businessMemory.getProfile(userId);
    if (!profile) {
      throw new Error("Perfil de negocio no encontrado");
    }

    // Generar nueva estrategia con actualizaciones
    const newStrategy = await this.generateStrategy({
      userId,
      businessName: profile.businessName,
      businessType: profile.businessType,
      businessDescription: profile.businessDescription ?? "",
      city: profile.city ?? "",
      country: profile.country ?? "",
      targetAudience: profile.targetAudience ?? "",
      brandTone: profile.brandTone ?? "",
      goals: profile.goals ?? [],
      ...updates,
    });

    return newStrategy;
  }
}

// Tipos para la respuesta raw de la IA
interface RawStrategyResponse {
  pillars: Array<{
    id?: string;
    name: string;
    description: string;
    targetPercentage: number;
    contentTypes?: string[];
    topics?: string[];
    examples?: string[];
  }>;
  postingFrequency?: number;
  bestPostingTimes?: {
    days?: string[];
    hours?: number[];
    timezone?: string;
    reasoning?: string;
  };
  toneGuidelines?: string;
  visualGuidelines?: string;
  hashtagStrategy?: HashtagStrategy;
  summary?: string;
}

// Exportar tipos para uso externo
export type { StrategistInput, StrategistOutput, RawStrategyResponse };

// Singleton instance
export const strategistAgent = new StrategistAgent();
