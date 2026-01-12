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
}

interface AIRecommendation {
  title: string;
  description: string;
  priority: "alta" | "media" | "baja";
  category: "engagement" | "reach" | "website" | "content" | "timing" | "stories";
  actionItems: string[];
}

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
  
  const { instagram, facebook, businessType, businessDescription, goals } = request;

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

  const businessContext = businessType || businessDescription ? `
CONTEXTO DEL NEGOCIO:
${businessType ? `- Tipo: ${businessType}` : ''}
${businessDescription ? `- Descripción: ${businessDescription}` : ''}
${goals?.length ? `- Objetivos: ${goals.join(', ')}` : ''}
` : '';

  const prompt = `Eres un experto Community Manager y analista de redes sociales con más de 10 años de experiencia ayudando a pequeñas empresas en Latinoamérica a crecer su presencia digital.

${businessContext}

${instagramSection}

${facebookSection}

TAREA:
Analiza estas métricas como un experto y proporciona un análisis estratégico completo. Tu respuesta debe ser en JSON con esta estructura exacta:

{
  "summary": "Resumen ejecutivo de 2-3 oraciones sobre el estado general de las redes sociales",
  "recommendations": [
    {
      "title": "Título corto y accionable",
      "description": "Explicación detallada de por qué esta recomendación es importante",
      "priority": "alta|media|baja",
      "category": "engagement|reach|website|content|timing|stories",
      "actionItems": ["Acción específica 1", "Acción específica 2", "Acción específica 3"]
    }
  ],
  "insights": {
    "strengths": ["Fortaleza 1", "Fortaleza 2"],
    "opportunities": ["Oportunidad 1", "Oportunidad 2"],
    "concerns": ["Preocupación 1 si hay alguna"]
  },
  "bestPostingTimes": {
    "days": ["lunes", "miércoles", "viernes"],
    "hours": ["10:00", "18:00", "20:00"]
  }
}

Genera entre 4 y 6 recomendaciones priorizadas. Sé específico y práctico en tus sugerencias. Enfócate especialmente en:
1. Aumentar clics al sitio web (muy importante para conversiones)
2. Mejorar engagement y retención
3. Optimizar horarios de publicación
4. Estrategia de contenido basada en lo que funciona
5. Mejorar rendimiento de Stories si hay datos

Responde SOLO con el JSON, sin texto adicional.`;

  const message = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 2048,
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
