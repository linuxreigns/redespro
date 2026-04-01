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
  } = request;

  const fileContext = fileNames.length > 0
    ? `\nCONTEXTO DE IMÁGENES/ARCHIVOS:\nLos nombres de los archivos subidos contienen pistas sobre el contenido visual:\n${fileNames.map(name => `- ${name.replace(/[-_]/g, ' ').replace(/\.[^.]+$/, '')}`).join('\n')}\nUsa esta información para hacer el post más relevante y específico al contenido visual.`
    : "";

  const contentTypeLabel =
    contentType === "caption"
      ? "un caption breve y atractivo"
      : contentType === "post"
        ? "un post largo y detallado"
        : "un story text para historias";

  const objectiveText =
    objective === "mensajes"
      ? "generar contactos y mensajes"
      : objective === "visitas"
        ? "atraer visitas al perfil"
        : "impulsar ventas directas";

  const locationContext = city ? `- Ubicación: ${city}` : "";

  const prompt = `Eres un experto en marketing para redes sociales, especializado en pequeños negocios en Latinoamérica.

CONTEXTO DEL NEGOCIO:
- Tipo: ${businessType}
- Descripción: ${businessDescription}
- Objetivo: ${objectiveText}
${industry ? `- Industria: ${industry}` : ""}
- Tono: ${tone}
${locationContext}
${fileContext}

TAREA:
Genera ${contentTypeLabel} para Instagram/Facebook que sea:
1. Atractivo y relevante para el objetivo del negocio
2. Con tono ${tone}
3. En idioma ${language}
${includeHashtags ? `4. Incluye hashtags relevantes (máximo 15). IMPORTANTE: Genera hashtags específicos de la ubicación del negocio${city ? ` (${city})` : ""}. Incluye hashtags del país, ciudad, y región donde opera el negocio. Por ejemplo si está en Panamá incluye #Panama #PanamaCity #PTY #507 #HechoEnPanama, si está en México incluye #Mexico #CDMX #HechoEnMexico, etc. También incluye hashtags de la industria como educación (#Educacion #Aprendizaje), negocios (#Emprendedores #Pymes), etc.` : ""}
${includeEmojis ? "5. Usa emojis naturales pero no excesivos" : ""}
${fileNames.length > 0 ? "6. Relaciona el contenido con las imágenes/videos según los nombres de archivo" : ""}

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
      temperature: 0.7,
    });

    const textContent = message.choices[0]?.message?.content;
    if (!textContent) {
      throw new Error("La IA no generó contenido. Intenta de nuevo.");
    }

    return textContent.trim();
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
