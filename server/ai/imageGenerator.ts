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
    professional: "clean, modern, corporate photography style with excellent natural lighting, sharp focus, and professional composition",
    casual: "warm, friendly, lifestyle photography with soft natural lighting and genuine authentic feel",
    artistic: "creative, artistic composition with unique visual elements, rich colors, and professional lighting",
    minimalist: "simple, elegant, minimalist design with lots of white space, clean lines, and subtle details",
  };

  const styleDesc = styleDescriptions[style];

  let prompt = `PHOTOREALISTIC commercial photography for a ${businessType} business. Shot with a professional DSLR camera, natural lighting, real-world setting.\n\n`;
  
  prompt += `BUSINESS CONTEXT:\n`;
  prompt += `- Industry/Type: ${businessType}\n`;
  prompt += `- Description: ${businessDescription}\n\n`;
  
  if (postContent) {
    prompt += `POST CONTENT TO COMPLEMENT:\n"${postContent.substring(0, 300)}"\n\n`;
  }

  prompt += `CRITICAL PHOTOREALISM REQUIREMENTS:\n`;
  prompt += `- MUST look like a REAL photograph taken by a professional photographer, NOT AI-generated or CGI\n`;
  prompt += `- Use natural, vibrant colors with rich saturation - avoid flat or washed-out tones\n`;
  prompt += `- Include realistic textures, natural shadows, and depth of field\n`;
  prompt += `- Show real products, real people, or real scenarios that a ${businessType} would actually photograph\n`;
  prompt += `- Style: ${styleDesc}\n`;
  prompt += `- Lighting: Natural daylight or professional studio lighting with realistic highlights and shadows\n`;
  prompt += `- Colors: Warm, inviting, and vibrant - typical of high-quality social media content\n`;
  prompt += `- NO text, NO logos, NO watermarks, NO overlays, NO artificial filters\n`;
  prompt += `- The image should be indistinguishable from a real professional photograph`;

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
    quality: "standard",
    style: "vivid",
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

  const response = await openai.images.generate({
    model: "dall-e-3",
    prompt,
    n: 1,
    size,
    quality: "standard",
    style: "vivid",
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
    }
  }

  return {
    url: storedUrl,
    previewUrl: openaiUrl,
    storedPath: storedUrl,
    revisedPrompt: imageData.revised_prompt,
  };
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
