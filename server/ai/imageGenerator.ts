import OpenAI from "openai";
import { Storage } from "@google-cloud/storage";

interface ImageGenerationRequest {
  businessType: string;
  businessDescription: string;
  postContent?: string;
  style?: "professional" | "casual" | "artistic" | "minimalist" | "viral";
  objective?: string;
  targetAudience?: string;
  brandTone?: string;
  pageName?: string;
  colorVibe?: "vibrante" | "pastel" | "premium" | "neon";
  mood?: "alegre" | "inspirador" | "urgente" | "confiable";
  allowTextOverlay?: boolean;
  includeLogo?: boolean;
  logoText?: string;
  size?: "1024x1024" | "1024x1792" | "1792x1024";
}

interface GeneratedImage {
  url: string;
  previewUrl?: string;
  storedPath?: string;
  revisedPrompt?: string;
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

function buildImagePrompt(request: ImageGenerationRequest): string {
  const {
    businessType,
    businessDescription,
    postContent,
    style = "viral",
    objective,
    targetAudience,
    brandTone,
    pageName,
    colorVibe = "vibrante",
    mood = "alegre",
    allowTextOverlay = true,
    includeLogo = true,
    logoText,
  } = request;

  const styleDescriptions: Record<string, string> = {
    professional: "premium commercial photography, clean hierarchy, polished details, high-end brand aesthetic",
    casual: "authentic lifestyle capture, natural light, human warmth, spontaneous social media feel",
    artistic: "bold art direction, dramatic composition, cinematic lighting, expressive color grading",
    minimalist: "clean composition, negative space, sharp focal point, elegant and modern look",
    viral: "high stopping power visual, contrast-rich composition, emotionally charged scene, thumb-stopping first impression",
  };

  const styleDesc = styleDescriptions[style];
  const paletteByVibe: Record<string, string> = {
    vibrante: "electric cyan, warm yellow, coral, vivid magenta, energetic contrast",
    pastel: "soft peach, mint, sky blue, lavender, clean low-contrast harmony",
    premium: "deep navy, gold accents, ivory highlights, polished contrast",
    neon: "neon blue, hot pink, purple gradients, high contrast glow",
  };
  const moodDirection: Record<string, string> = {
    alegre: "joyful energy, optimistic expressions, positive momentum",
    inspirador: "aspirational emotion, confidence, transformation and progress",
    urgente: "high urgency, dynamic composition, action-first framing",
    confiable: "credibility, clarity, clean structure and trustworthy feel",
  };
  const palette = paletteByVibe[colorVibe] || paletteByVibe.vibrante;
  const moodLine = moodDirection[mood] || moodDirection.alegre;
  const headlineSeed = (postContent || "").replace(/\s+/g, " ").trim();
  const safeHeadline = headlineSeed ? headlineSeed.slice(0, 90) : "";
  const logoLabel = (logoText || pageName || businessType).trim();
  const normalizedObjective = (objective || "").toLowerCase();
  const objectiveLine =
    normalizedObjective.includes("venta") || normalizedObjective.includes("sales")
      ? "Primary objective: drive purchase intent and immediate action."
      : normalizedObjective.includes("visita")
      ? "Primary objective: drive profile/site visits with clear curiosity trigger."
      : normalizedObjective.includes("mensaje")
      ? "Primary objective: trigger direct messages and conversations."
      : "Primary objective: maximize engagement and shareability.";

  const audienceLine = targetAudience?.trim()
    ? `Target audience: ${targetAudience.trim()}.`
    : "Target audience: Spanish-speaking social media users interested in practical value and relatable content.";

  const toneLine = brandTone?.trim()
    ? `Brand tone: ${brandTone.trim()}.`
    : "Brand tone: confident, modern, trustworthy, energetic.";

  let prompt = `Create a premium social media creative for brand "${pageName || businessType}". `;
  prompt += `Business type: ${businessType}. Business context: ${businessDescription}. `;
  prompt += `${objectiveLine} ${audienceLine} ${toneLine} `;
  prompt += `Visual direction: ${styleDesc}. `;
  prompt += `Color palette: ${palette}. Mood: ${moodLine}. `;

  const businessContexts: Record<string, string> = {
    restaurante:
      "Scene: irresistible hero shot of food with texture detail, steam, layered depth, and appetizing close foreground.",
    restaurant:
      "Scene: irresistible hero shot of food with texture detail, steam, layered depth, and appetizing close foreground.",
    cafe:
      "Scene: cozy coffee ritual moment with premium latte art, warm atmosphere, inviting hands-on interaction.",
    cafetería:
      "Scene: cozy coffee ritual moment with premium latte art, warm atmosphere, inviting hands-on interaction.",
    tienda:
      "Scene: high-conversion product showcase in real lifestyle context, clear focal product, believable customer moment.",
    retail:
      "Scene: high-conversion product showcase in real lifestyle context, clear focal product, believable customer moment.",
    belleza:
      "Scene: aspirational beauty transformation moment, healthy skin/hair texture, flattering light, confidence expression.",
    beauty:
      "Scene: aspirational beauty transformation moment, healthy skin/hair texture, flattering light, confidence expression.",
    fitness:
      "Scene: energetic movement moment, dynamic angle, sweat and effort realism, motivational post-workout emotion.",
    gimnasio:
      "Scene: energetic movement moment, dynamic angle, sweat and effort realism, motivational post-workout emotion.",
    educación:
      "Scene: engaging learning moment with clear progress signal, positive facial expressions, practical achievement emotion.",
    escuela:
      "Scene: engaging learning moment with clear progress signal, positive facial expressions, practical achievement emotion.",
    default:
      "Scene: real-world business moment with human presence, clear subject hierarchy, and immediate emotional hook."
  };

  const businessLower = businessType.toLowerCase();
  let context = businessContexts.default;
  for (const [key, value] of Object.entries(businessContexts)) {
    if (businessLower.includes(key)) {
      context = value;
      break;
    }
  }
  prompt += `${context} `;

  if (postContent) {
    prompt += `Message to visualize: ${postContent.substring(0, 280)}. `;
  }

  prompt += "Composition requirements: strong foreground subject, depth layers, clean background separation, social-feed legibility at small size. ";
  if (allowTextOverlay) {
    prompt += `Add clear Spanish headline text overlay with marketing impact (max 6 words), highly readable typography, strong contrast, short and punchy. `;
    if (safeHeadline) {
      prompt += `Suggested headline idea based on campaign: "${safeHeadline}". `;
    }
  }
  if (includeLogo) {
    prompt += `Include a subtle brand logo/brand mark placement (top-left or bottom-right). If exact logo asset is unavailable, create a clean brand badge using label "${logoLabel}" without distortion. `;
  }
  prompt += "Marketing requirements: visual hook in first glance, clear emotional payoff, high shareability, ad-quality production value. ";
  prompt += "Quality requirements: realistic textures, premium lighting, cinematic but natural color grading, no plastic/AI artifacts. ";
  prompt += "Hard constraints: no watermark, no random gibberish text, no UI screenshot look, no cluttered infographic layout. ";
  prompt += "Do not generate childish aesthetics, cartoons, clip-art, basic school-poster style, or low-effort template look.";

  console.log("[AI Image] Generated prompt for:", businessType, "- Length:", prompt.length);
  return prompt;
}

export async function generateImage(
  request: ImageGenerationRequest
): Promise<GeneratedImage> {
  const openai = getOpenAIClient();

  const prompt = buildImagePrompt(request);
  const size = request.size || "1024x1024";

  const response = await openai.images.generate({
    model: "dall-e-3",
    prompt,
    n: 1,
    size,
    quality: "hd",
    style: "natural",
  });

  const imageData = response.data?.[0];
  if (!imageData || !imageData.url) {
    throw new Error("No image URL in response");
  }

  return {
    url: imageData.url,
    revisedPrompt: imageData.revised_prompt,
  };
}

export async function generateAndStoreImage(
  request: ImageGenerationRequest,
  userId: string
): Promise<GeneratedImage> {
  const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;

  const openai = getOpenAIClient();
  const prompt = buildImagePrompt(request);
  const size = request.size || "1024x1024";

  console.log("[AI Image] Generating with DALL-E 3, prompt length:", prompt.length);

  try {
    const response = await openai.images.generate({
      model: "dall-e-3",
      prompt,
      n: 1,
      size,
      quality: "hd",
      style: "natural",
      response_format: "url",
    });

    const imageData = response.data?.[0];
    if (!imageData || !imageData.url) {
      throw new Error("No image URL in response");
    }

    console.log("[AI Image] Got URL from OpenAI, length:", imageData.url.length);

    const openaiUrl = imageData.url;
    let storedUrl = openaiUrl;

    if (bucketId) {
      try {
        console.log("[AI Image] Downloading image to store...");
        const imageResponse = await fetch(openaiUrl);
        if (!imageResponse.ok) {
          throw new Error(`Failed to download image: ${imageResponse.status}`);
        }
        const arrayBuffer = await imageResponse.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const timestamp = Date.now();
        const filename = `ai-generated-${timestamp}.png`;
        const storagePath = `uploads/${userId}/${filename}`;

        const storage = new Storage();
        const bucket = storage.bucket(bucketId);
        const file = bucket.file(storagePath);

        await file.save(buffer, {
          metadata: {
            contentType: "image/png",
            metadata: {
              aiGenerated: "true",
              prompt: prompt.substring(0, 500),
            },
          },
        });

        storedUrl = `/objects/uploads/${userId}/${filename}`;
        console.log("[AI Image] Stored at:", storedUrl);
      } catch (error) {
        console.error("[AI Image] Storage error, using OpenAI URL:", error);
        // Continue with OpenAI URL as fallback
      }
    }

    return {
      url: storedUrl,
      previewUrl: openaiUrl,
      storedPath: storedUrl,
      revisedPrompt: imageData.revised_prompt,
    };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes("API key")) {
        throw new Error("API key de OpenAI inválida. Verifica tu configuración.");
      }
      if (error.message.includes("rate limit") || error.message.includes("429")) {
        throw new Error("Límite de generación de imágenes alcanzado. Espera un momento.");
      }
      if (error.message.includes("content policy")) {
        throw new Error("El contenido solicitado viola las políticas de uso. Intenta con otra descripción.");
      }
    }
    console.error("[AI Image] Generation error:", error);
    throw new Error("Error al generar imagen. Intenta de nuevo con una descripción diferente.");
  }
}

export async function generateMultipleImages(
  request: ImageGenerationRequest,
  count: number = 3,
  userId?: string
): Promise<GeneratedImage[]> {
  const images: GeneratedImage[] = [];

  for (let i = 0; i < count; i++) {
    try {
      const image = userId 
        ? await generateAndStoreImage(request, userId)
        : await generateImage(request);
      images.push(image);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    } catch (error) {
      console.error(`Error generating image ${i + 1}:`, error);
      throw error;
    }
  }

  return images;
}
