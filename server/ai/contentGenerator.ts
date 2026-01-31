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
}

function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY environment variable is not set. Please configure your OpenAI API key in the Replit secrets."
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

  const prompt = `Eres un experto en marketing para redes sociales, especializado en pequeños negocios en Latinoamérica.

CONTEXTO DEL NEGOCIO:
- Tipo: ${businessType}
- Descripción: ${businessDescription}
- Objetivo: ${objectiveText}
${industry ? `- Industria: ${industry}` : ""}
- Tono: ${tone}
${fileContext}

TAREA:
Genera ${contentTypeLabel} para Instagram/Facebook que sea:
1. Atractivo y relevante para el objetivo del negocio
2. Con tono ${tone}
3. En idioma ${language}
${includeHashtags ? `4. Incluye hashtags relevantes (máximo 15). IMPORTANTE: Siempre incluye hashtags de Panamá como #Panama #PanamaCity #PTY #507 #HechoEnPanama #EmprendedoresPanama #NegociosPanama #PymePanama #EducacionPanama #AprendePanama y otros relevantes al negocio y ubicación` : ""}
${includeEmojis ? "5. Usa emojis naturales pero no excesivos" : ""}
${fileNames.length > 0 ? "6. Relaciona el contenido con las imágenes/videos según los nombres de archivo" : ""}

Genera solo el contenido, sin explicaciones adicionales.`;

  const message = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: prompt,
      },
    ],
  });

  const textContent = message.choices[0]?.message?.content;
  if (!textContent) {
    throw new Error("No text content in response");
  }

  return textContent;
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
      throw error;
    }
  }

  return contents;
}
