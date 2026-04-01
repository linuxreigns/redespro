import OpenAI from "openai";
import { Storage } from "@google-cloud/storage";

interface ImageGenerationRequest {
  businessType: string;
  businessDescription: string;
  postContent?: string;
  style?: "professional" | "casual" | "artistic" | "minimalist";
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
  const { businessType, businessDescription, postContent, style = "professional" } = request;

  const styleDescriptions: Record<string, string> = {
    professional: "editorial magazine quality, Canon 5D Mark IV, 50mm f/1.8 lens, shallow depth of field",
    casual: "candid lifestyle shot, natural window light, iPhone 15 Pro quality, authentic moment",
    artistic: "creative composition, golden hour lighting, Hasselblad medium format look",
    minimalist: "clean product photography, soft box lighting, white seamless background",
  };

  const styleDesc = styleDescriptions[style];

  // Build a prompt that sounds like a real photography brief, not AI instructions
  let prompt = `Professional photograph for ${businessType}: ${businessDescription}. `;
  
  // Add specific photography context based on business type
  const businessContexts: Record<string, string> = {
    restaurante: "appetizing food photography with steam rising, fresh ingredients visible, wooden table setting",
    restaurant: "appetizing food photography with steam rising, fresh ingredients visible, wooden table setting",
    cafe: "cozy coffee shop atmosphere, latte art, warm ambient lighting, rustic decor",
    cafetería: "cozy coffee shop atmosphere, latte art, warm ambient lighting, rustic decor",
    tienda: "attractive product display, lifestyle context, customer browsing",
    retail: "attractive product display, lifestyle context, customer browsing",
    belleza: "beauty salon interior, happy client, professional stylist at work",
    beauty: "beauty salon interior, happy client, professional stylist at work",
    fitness: "gym environment, athletic person mid-workout, motivational energy",
    gimnasio: "gym environment, athletic person mid-workout, motivational energy",
    default: "authentic business scene, real customers, everyday moment captured"
  };

  const businessLower = businessType.toLowerCase();
  let context = businessContexts.default;
  for (const [key, value] of Object.entries(businessContexts)) {
    if (businessLower.includes(key)) {
      context = value;
      break;
    }
  }

  prompt += context + ". ";
  
  if (postContent) {
    prompt += `Scene depicts: ${postContent.substring(0, 150)}. `;
  }

  prompt += `Technical specs: ${styleDesc}. `;
  prompt += `Shot on location with available light, genuine textures and imperfections. `;
  prompt += `Colors are true-to-life with natural skin tones. `;
  prompt += `CRITICAL: absolutely NO text, NO words, NO letters, NO numbers, NO logos, NO signs, NO captions, NO watermarks anywhere in the image. Pure photography only.`;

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
