import OpenAI from "openai";

interface ContentGenerationRequest {
  businessType: string;
  businessDescription: string;
  objective: string;
  tone: string;
  industry?: string;
  contentType: "caption" | "post" | "story";
  includeHashtags?: boolean;
  includeEmojis?: boolean;
  language?: string;
  fileNames?: string[];
  city?: string;
  profileContext?: string;
  strategyContext?: string;
}

async function polishContentWithEditor(
  openai: OpenAI,
  original: string,
  context: {
    businessType: string;
    objective: string;
    tone: string;
    contentType: "caption" | "post" | "story";
    language: string;
  }
): Promise<string> {
  const { businessType, objective, tone, contentType, language } = context;
  const objectiveText =
    objective === "mensajes"
      ? "generar contactos y mensajes"
      : objective === "visitas"
        ? "atraer visitas al perfil"
        : "impulsar ventas directas";

  const editPrompt = `Reescribe el siguiente contenido para que se sienta PREMIUM y profesional.

Contexto:
- Tipo de negocio: ${businessType}
- Objetivo: ${objectiveText}
- Tono requerido: ${tone}
- Tipo de contenido: ${contentType}
- Idioma: ${language}

Reglas:
1. Mantén la intención original, pero mejora claridad, autoridad y persuasión.
2. Elimina frases genéricas, relleno, clichés y tono infantil.
3. Haz el CTA específico y accionable.
4. Mantén naturalidad para redes sociales (sin sonar robótico).
5. Devuelve solo el texto final.

Texto original:
${original}`;

  const edited = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 1024,
    temperature: 0.45,
    messages: [
      {
        role: "system",
        content:
          "Eres editor senior de copy para marcas. Elevas calidad sin perder naturalidad y sin inventar datos.",
      },
      {
        role: "user",
        content: editPrompt,
      },
    ],
  });

  const editedText = edited.choices[0]?.message?.content?.trim();
  return editedText || original;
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

export async function generateContent(
  request: ContentGenerationRequest
): Promise<string> {
  const openai = getOpenAIClient();

  const {
    businessType,
    businessDescription,
    objective,
    tone,
    industry,
    contentType,
    includeHashtags = true,
    includeEmojis = true,
    language = "es",
    fileNames = [],
    city = "",
    profileContext = "",
    strategyContext = "",
  } = request;

  const fileContext = fileNames.length > 0
    ? `\nCONTEXTO DE IMÁGENES/ARCHIVOS:\nLos nombres de los archivos subidos contienen pistas sobre el contenido visual:\n${fileNames.map(name => `- ${name.replace(/[-_]/g, ' ').replace(/\.[^.]+$/, '')}`).join('\n')}\nUsa esta información para hacer el post más relevante y específico al contenido visual.`
    : "";

  const contentTypeLabel =
    contentType === "caption"
      ? "un caption con hook, valor y cierre"
      : contentType === "post"
        ? "un post de alto valor con estructura clara"
        : "un texto breve para story con impacto inmediato";

  const objectiveText =
    objective === "mensajes"
      ? "generar contactos y mensajes"
      : objective === "visitas"
        ? "atraer visitas al perfil"
        : "impulsar ventas directas";

  const locationContext = city ? `- Ubicación: ${city}` : "";
  const activeProfileContext = profileContext
    ? `\nCONTEXTO DEL PERFIL ACTIVO:\n${profileContext}\n`
    : "";
  const activeStrategyContext = strategyContext
    ? `\nCONTEXTO DE ESTRATEGIA ACTIVA:\n${strategyContext}\n`
    : "";

  const prompt = `Eres un estratega senior de contenido para marcas en Latinoamérica. Escribes como copywriter profesional de pago, no como principiante.

CONTEXTO DEL NEGOCIO:
- Tipo: ${businessType}
- Descripción: ${businessDescription}
- Objetivo: ${objectiveText}
${industry ? `- Industria: ${industry}` : ""}
- Tono: ${tone}
${locationContext}
${fileContext}
${activeProfileContext}
${activeStrategyContext}

TAREA:
Genera ${contentTypeLabel} para Instagram/Facebook que sea:
1. Atractivo y relevante para el objetivo del negocio
2. Con tono ${tone}
3. En idioma ${language}
${includeHashtags ? `4. Incluye hashtags relevantes (máximo 10). IMPORTANTE: Genera hashtags específicos de la ubicación del negocio${city ? ` (${city})` : ""}. Incluye hashtags del país, ciudad, y región donde opera el negocio. Por ejemplo si está en Panamá incluye #Panama #PanamaCity #PTY #507 #HechoEnPanama, si está en México incluye #Mexico #CDMX #HechoEnMexico, etc. También incluye hashtags de la industria como educación (#Educacion #Aprendizaje), negocios (#Emprendedores #Pymes), etc.` : ""}
${includeEmojis ? "5. Usa emojis naturales pero no excesivos" : ""}
${fileNames.length > 0 ? "6. Relaciona el contenido con las imágenes/videos según los nombres de archivo" : ""}
7. Evita tono infantil, frases vacías y clichés.
8. Usa lenguaje claro, específico, con propuesta de valor y CTA accionable.
9. No inventes datos verificables (precios, direcciones, promociones) si no aparecen en el contexto.

Genera solo el contenido, sin explicaciones adicionales.`;

  try {
    const message = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.55,
    });

    const textContent = message.choices[0]?.message?.content;
    if (!textContent) {
      throw new Error("La IA no generó contenido. Intenta de nuevo.");
    }

    const polished = await polishContentWithEditor(openai, textContent.trim(), {
      businessType,
      objective,
      tone,
      contentType,
      language,
    });

    return polished.trim();
  } catch (error) {
    if (error instanceof OpenAI.APIError) {
      if (error.status === 429) {
        throw new Error("Límite de tasa alcanzado. Espera un momento e intenta de nuevo.");
      }
      if (error.status === 401) {
        throw new Error("API key de OpenAI inválida. Verifica tu configuración.");
      }
      if (error.status === 503) {
        throw new Error("Servicio de IA temporalmente no disponible. Intenta en unos minutos.");
      }
      throw new Error(`Error de OpenAI: ${error.message}`);
    }
    throw error;
  }
}

export async function generateMultipleContents(
  request: ContentGenerationRequest,
  count: number = 3
): Promise<string[]> {
  const contents: string[] = [];

  for (let i = 0; i < count; i++) {
    try {
      const content = await generateContent(request);
      contents.push(content);
      // Small delay to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 500));
    } catch (error) {
      console.error(`Error generating content ${i + 1}:`, error);
      // If this is the first content, throw the error
      // Otherwise, return what we have so far
      if (contents.length === 0) {
        throw error;
      }
      break;
    }
  }

  if (contents.length === 0) {
    throw new Error("No se pudo generar contenido. Verifica tu configuración e intenta de nuevo.");
  }

  return contents;
}
