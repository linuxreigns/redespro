import OpenAI from "openai";

interface InstagramMetrics {
  followers: number;
  followersChange: number;
  reach: number;
  reachGrowth: number;
  impressions: number;
  profileViews: number;
  websiteClicks: number;
  engagementRate: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  totalSaved: number;
  storyMetrics?: {
    totalImpressions: number;
    totalReach: number;
    totalReplies: number;
    avgExitRate: number;
    avgCompletionRate: number;
  };
  contentTypeBreakdown?: Record<string, { count: number; avgEngagement: number }>;
  hourlyEngagement?: Record<number, number>;
  dayOfWeekEngagement?: Record<string, number>;
}

interface FacebookMetrics {
  pageFollowers: number;
  pageLikes: number;
  pageImpressions: number;
  postEngagements: number;
  websiteClicks: number;
  netFansGrowth: number;
  videoViews: number;
  videoViewTime: number;
  hourlyEngagement?: Record<number, number>;
  dayOfWeekEngagement?: Record<string, number>;
}

interface AnalysisRequest {
  instagram: InstagramMetrics | null;
  facebook: FacebookMetrics | null;
  businessType?: string;
  businessDescription?: string;
  goals?: string[];
  city?: string;
  profileContext?: string;
}

interface AIRecommendation {
  title: string;
  description: string;
  priority: "alta" | "media" | "baja";
  category: "engagement" | "reach" | "website" | "content" | "timing" | "stories";
  actionItems: string[];
  suggestedAction?: {
    type: "create_post" | "schedule_series" | "update_schedule" | "create_story";
    platform: "instagram" | "facebook" | "both";
    suggestedContent?: string;
    suggestedTime?: string;
  };
}

export type { AIRecommendation, AnalysisResult, AnalysisRequest };

interface AnalysisResult {
  summary: string;
  recommendations: AIRecommendation[];
  insights: {
    strengths: string[];
    opportunities: string[];
    concerns: string[];
  };
  bestPostingTimes: {
    days: string[];
    hours: string[];
  };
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

export async function analyzeInsights(request: AnalysisRequest): Promise<AnalysisResult> {
  const openai = getOpenAIClient();
  
  const { instagram, facebook, businessType, businessDescription, goals, profileContext } = request;

  const instagramSection = instagram ? `
MÉTRICAS DE INSTAGRAM:
- Seguidores: ${instagram.followers} (cambio: ${instagram.followersChange >= 0 ? '+' : ''}${instagram.followersChange})
- Alcance: ${instagram.reach} (crecimiento: ${instagram.reachGrowth >= 0 ? '+' : ''}${instagram.reachGrowth}%)
- Impresiones: ${instagram.impressions}
- Visitas al perfil: ${instagram.profileViews}
- Clics al sitio web: ${instagram.websiteClicks}
- Tasa de engagement: ${instagram.engagementRate}%
- Total likes: ${instagram.totalLikes}
- Total comentarios: ${instagram.totalComments}
- Total compartidos: ${instagram.totalShares}
- Total guardados: ${instagram.totalSaved}
${instagram.storyMetrics ? `
MÉTRICAS DE STORIES:
- Impresiones: ${instagram.storyMetrics.totalImpressions}
- Alcance: ${instagram.storyMetrics.totalReach}
- Respuestas: ${instagram.storyMetrics.totalReplies}
- Tasa de salida promedio: ${instagram.storyMetrics.avgExitRate}%
- Tasa de completado: ${instagram.storyMetrics.avgCompletionRate}%
` : ''}
${instagram.contentTypeBreakdown ? `
RENDIMIENTO POR TIPO DE CONTENIDO:
${Object.entries(instagram.contentTypeBreakdown).map(([type, data]) => 
  `- ${type}: ${data.count} posts, ${data.avgEngagement} engagement promedio`
).join('\n')}
` : ''}
` : 'Instagram no conectado';

  const facebookSection = facebook ? `
MÉTRICAS DE FACEBOOK:
- Seguidores de página: ${facebook.pageFollowers}
- Me gusta de página: ${facebook.pageLikes}
- Impresiones de página: ${facebook.pageImpressions}
- Interacciones en posts: ${facebook.postEngagements}
- Clics al sitio web: ${facebook.websiteClicks}
- Crecimiento neto de fans: ${facebook.netFansGrowth >= 0 ? '+' : ''}${facebook.netFansGrowth}
- Visualizaciones de video: ${facebook.videoViews}
` : 'Facebook no conectado';

  const { city } = request;
  
  const businessContext = businessType || businessDescription ? `
CONTEXTO DEL NEGOCIO:
${businessType ? `- Tipo: ${businessType}` : ''}
${businessDescription ? `- Descripción: ${businessDescription}` : ''}
${city ? `- Ubicación: ${city}` : ''}
${goals?.length ? `- Objetivos: ${goals.join(', ')}` : ''}
` : '';

  const profileContextSection = profileContext
    ? `
CONTEXTO ADICIONAL DEL PERFIL ACTIVO:
${profileContext}
`
    : "";

  const prompt = `Eres un Senior Community Manager con 15+ años de experiencia ayudando a PYMES en Latinoamérica a crecer en redes sociales. Tu especialidad es convertir métricas en acciones concretas que generan resultados inmediatos.

${businessContext}
${profileContextSection}

${instagramSection}

${facebookSection}

TAREA:
Analiza estas métricas como un experto y genera recomendaciones ALTAMENTE ACCIONABLES. Para cada recomendación, incluye una acción sugerida que el usuario pueda aplicar con un solo clic.

Tu respuesta debe ser en JSON con esta estructura exacta:

{
  "summary": "Resumen ejecutivo de 2-3 oraciones. Sé directo y estratégico.",
  "recommendations": [
    {
      "title": "Título corto y accionable (máx 8 palabras)",
      "description": "Explicación de por qué esta acción es importante basándote en los datos reales",
      "priority": "alta|media|baja",
      "category": "engagement|reach|website|content|timing|stories",
      "actionItems": ["Acción específica 1", "Acción específica 2", "Acción específica 3"],
      "suggestedAction": {
        "type": "create_post|schedule_series|update_schedule|create_story",
        "platform": "instagram|facebook|both",
        "suggestedContent": "Texto del post o story sugerido listo para publicar. Incluye emojis y hashtags si aplica.",
        "suggestedTime": "HH:MM (hora óptima basada en el análisis)"
      }
    }
  ],
  "insights": {
    "strengths": ["Fortaleza basada en datos reales"],
    "opportunities": ["Oportunidad identificada en los datos"],
    "concerns": ["Preocupación si hay alguna"]
  },
  "bestPostingTimes": {
    "days": ["lunes", "miércoles", "viernes"],
    "hours": ["10:00", "18:00", "20:00"]
  }
}

REGLAS IMPORTANTES:
1. Genera exactamente 5 recomendaciones priorizadas de alta a baja
2. CADA recomendación DEBE tener suggestedAction con contenido listo para publicar
3. El suggestedContent debe ser un post/story COMPLETO y atractivo, no un placeholder
4. Basa las horas sugeridas en los datos de engagement por hora si están disponibles
5. El contenido sugerido debe ser relevante para el tipo de negocio
6. Incluye hashtags relevantes (máximo 10) en el contenido sugerido. IMPORTANTE: Genera hashtags específicos de la ubicación del negocio. Incluye hashtags del país, ciudad y región donde opera. Por ejemplo: Panamá (#Panama #PTY #507 #HechoEnPanama), México (#Mexico #CDMX #HechoEnMexico), Colombia (#Colombia #Bogota), etc. También incluye hashtags de la industria relevantes
7. Sé creativo pero profesional en el contenido

Responde SOLO con el JSON, sin texto adicional.`;

  const message = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 3000,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "user",
        content: prompt,
      },
    ],
  });

  const textContent = message.choices[0]?.message?.content;
  if (!textContent) {
    throw new Error("No content in AI response");
  }

  try {
    const parsed = JSON.parse(textContent) as AnalysisResult;
    return parsed;
  } catch (parseError) {
    console.error("Failed to parse AI response:", textContent);
    throw new Error("Invalid AI response format");
  }
}
