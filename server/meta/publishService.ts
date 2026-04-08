import { db } from "../db";
import { socialConnections, scheduledPosts, ScheduledPost } from "../../shared/models/auth";
import { eq, and, lte } from "drizzle-orm";
import { decryptToken } from "../utils/encryption";

const GRAPH_API_VERSION = "v21.0";
const GRAPH_API_BASE = `https://graph.facebook.com/${GRAPH_API_VERSION}`;

// Convert relative URLs to absolute public URLs for Meta API
function getPublicMediaUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;

  // Meta Graph does not accept data URLs for media publishing
  if (url.startsWith("data:")) {
    return undefined;
  }

  // If already an absolute URL, return as-is
  if (url.startsWith("http://") || url.startsWith("https://")) {
    try {
      const parsed = new URL(url);
      const host = parsed.hostname.toLowerCase();
      // Meta must be able to fetch the media from public internet
      if (host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0") {
        return undefined;
      }
      return url;
    } catch {
      return undefined;
    }
  }

  // Convert relative URL to absolute using the configured public domain
  const domain = process.env.PUBLIC_DOMAIN || process.env.DEV_PUBLIC_DOMAIN;

  // If domain not configured, cannot produce a public URL
  if (!domain) {
    return undefined;
  }
  const normalizedDomain = domain.replace(/^https?:\/\//, "");
  const protocol = normalizedDomain.includes("localhost") || normalizedDomain.includes("127.0.0.1")
    ? "http"
    : "https";

  // Ensure URL starts with /
  const path = url.startsWith("/") ? url : `/${url}`;

  return `${protocol}://${normalizedDomain}${path}`;
}

interface PublishResult {
  success: boolean;
  postId?: string;
  error?: string;
}

function normalizeMetaError(rawError?: string): string {
  const msg = String(rawError || "").trim();
  const lower = msg.toLowerCase();
  if (!msg) return "Error al publicar.";

  if (lower.includes("url should represent a valid url") ||
      lower.includes("only photo or video can be accepted as media type")) {
    return "La imagen no tiene una URL pública válida para Meta.";
  }

  if (lower.includes("pages_manage_posts")) {
    return "Falta permiso de Facebook para publicar (pages_manage_posts). Reautoriza la conexión de Facebook aceptando todos los permisos.";
  }

  if (lower.includes("missing permission")) {
    return "Faltan permisos de Meta para publicar. Reautoriza la conexión y acepta todos los permisos solicitados.";
  }

  return msg;
}

async function waitForContainerReady(containerId: string, accessToken: string): Promise<{ success: boolean; status: string }> {
  let containerStatus = "IN_PROGRESS";
  let attempts = 0;
  const maxAttempts = 15;
  
  while (containerStatus === "IN_PROGRESS" && attempts < maxAttempts) {
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const statusResponse = await fetch(
      `${GRAPH_API_BASE}/${containerId}?fields=status_code&access_token=${accessToken}`
    );
    const statusData = await statusResponse.json();
    console.log(`[Instagram] Container ${containerId} status (attempt ${attempts + 1}):`, statusData);
    
    // Treat missing status_code as still processing
    containerStatus = statusData.status_code || "IN_PROGRESS";
    attempts++;
  }
  
  // Check final status
  if (containerStatus === "FINISHED") {
    return { success: true, status: containerStatus };
  } else if (containerStatus === "ERROR") {
    return { success: false, status: "ERROR" };
  } else {
    // Still IN_PROGRESS after max attempts - timeout
    console.error(`[Instagram] Container ${containerId} timed out after ${maxAttempts} attempts`);
    return { success: false, status: "TIMEOUT" };
  }
}

export async function publishToInstagram(
  userId: string,
  caption: string,
  imageUrls?: string[]
): Promise<PublishResult> {
  try {
    const [connection] = await db
      .select()
      .from(socialConnections)
      .where(
        and(
          eq(socialConnections.userId, userId),
          eq(socialConnections.platform, "instagram")
        )
      )
      .limit(1);

    if (!connection || !connection.pageAccessToken) {
      return { success: false, error: "No hay cuenta de Instagram conectada" };
    }

    const igUserId = connection.platformUserId;
    const accessToken = decryptToken(connection.pageAccessToken || "");

    if (!imageUrls || imageUrls.length === 0) {
      return { success: false, error: "Instagram requiere al menos una imagen." };
    }

    // Limit to 10 images (Instagram API limit)
    const urls = imageUrls.slice(0, 10);
    
    if (urls.length === 1) {
      // Single image post
      const imageUrl = urls[0];

      const containerResponse = await fetch(
        `${GRAPH_API_BASE}/${igUserId}/media`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image_url: imageUrl,
            caption: caption,
            access_token: accessToken,
          }),
        }
      );

      const containerData = await containerResponse.json();

      if (containerData.error) {
        console.error(`[Instagram] Container error:`, containerData.error);
        return { success: false, error: normalizeMetaError(containerData.error.message) };
      }

      const containerId = containerData.id;
      
      if (!containerId) {
        console.error(`[Instagram] No container ID returned`);
        return { success: false, error: "Instagram no pudo procesar la imagen. Verifica que sea JPEG o PNG." };
      }

      const containerResult = await waitForContainerReady(containerId, accessToken);
      if (!containerResult.success) {
        const errorMsg = containerResult.status === "TIMEOUT" 
          ? "La imagen está tardando mucho en procesarse. Intenta con una imagen más pequeña."
          : "Instagram no pudo procesar la imagen";
        return { success: false, error: errorMsg };
      }

      const publishResponse = await fetch(
        `${GRAPH_API_BASE}/${igUserId}/media_publish`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            creation_id: containerId,
            access_token: accessToken,
          }),
        }
      );

      const publishData = await publishResponse.json();

      if (publishData.error) {
        return { success: false, error: normalizeMetaError(publishData.error.message) };
      }

      return { success: true, postId: publishData.id };
    } else {
      // Carousel post (multiple images)

      // Step 1: Create individual containers for each image
      const childContainerIds: string[] = [];

      for (const imageUrl of urls) {

        const containerResponse = await fetch(
          `${GRAPH_API_BASE}/${igUserId}/media`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              image_url: imageUrl,
              is_carousel_item: true,
              access_token: accessToken,
            }),
          }
        );

        const containerData = await containerResponse.json();

        if (containerData.error) {
          return { success: false, error: `Error en imagen: ${normalizeMetaError(containerData.error.message)}` };
        }

        if (!containerData.id) {
          return { success: false, error: "Instagram no pudo procesar una de las imágenes" };
        }

        childContainerIds.push(containerData.id);
      }

      // Wait for all child containers to be ready
      for (const childId of childContainerIds) {
        const childResult = await waitForContainerReady(childId, accessToken);
        if (!childResult.success) {
          const errorMsg = childResult.status === "TIMEOUT"
            ? "Una imagen está tardando mucho en procesarse. Intenta con imágenes más pequeñas."
            : "Instagram no pudo procesar una de las imágenes";
          return { success: false, error: errorMsg };
        }
      }

      // Step 2: Create the carousel container

      const carouselResponse = await fetch(
        `${GRAPH_API_BASE}/${igUserId}/media`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            media_type: "CAROUSEL",
            children: childContainerIds.join(","),
            caption: caption,
            access_token: accessToken,
          }),
        }
      );

      const carouselData = await carouselResponse.json();

      if (carouselData.error) {
        return { success: false, error: normalizeMetaError(carouselData.error.message) };
      }

      const carouselId = carouselData.id;
      if (!carouselId) {
        return { success: false, error: "Instagram no pudo crear el carrusel" };
      }

      // Wait for carousel to be ready
      const carouselResult = await waitForContainerReady(carouselId, accessToken);
      if (!carouselResult.success) {
        const errorMsg = carouselResult.status === "TIMEOUT"
          ? "El carrusel está tardando mucho en procesarse. Intenta con menos imágenes."
          : "Instagram no pudo procesar el carrusel";
        return { success: false, error: errorMsg };
      }

      // Step 3: Publish the carousel
      const publishResponse = await fetch(
        `${GRAPH_API_BASE}/${igUserId}/media_publish`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            creation_id: carouselId,
            access_token: accessToken,
          }),
        }
      );

      const publishData = await publishResponse.json();

      if (publishData.error) {
        return { success: false, error: normalizeMetaError(publishData.error.message) };
      }

      return { success: true, postId: publishData.id };
    }
  } catch (error) {
    console.error("Error publishing to Instagram:", error);
    return { success: false, error: "Error al publicar en Instagram" };
  }
}

export async function publishToFacebook(
  userId: string,
  message: string,
  imageUrl?: string,
  options?: { allowTextFallback?: boolean }
): Promise<PublishResult> {
  try {
    const [connection] = await db
      .select()
      .from(socialConnections)
      .where(
        and(
          eq(socialConnections.userId, userId),
          eq(socialConnections.platform, "facebook")
        )
      )
      .limit(1);

    if (!connection || !connection.pageAccessToken || !connection.pageId) {
      return { success: false, error: "No hay página de Facebook conectada" };
    }

    const pageId = connection.pageId;
    const accessToken = decryptToken(connection.pageAccessToken || "");

    const publishTextOnly = async (): Promise<PublishResult> => {
      const response = await fetch(`${GRAPH_API_BASE}/${pageId}/feed`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, access_token: accessToken }),
      });

      const data = await response.json();
      if (data.error) {
        return { success: false, error: normalizeMetaError(data.error.message) };
      }
      return { success: true, postId: data.id || data.post_id };
    };

    if (!imageUrl) {
      return publishTextOnly();
    }

    const photoResponse = await fetch(`${GRAPH_API_BASE}/${pageId}/photos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: imageUrl, message, access_token: accessToken }),
    });

    const photoData = await photoResponse.json();
    if (!photoData.error) {
      return { success: true, postId: photoData.id || photoData.post_id };
    }

    // Fallback opcional: si la URL de media no es válida/pública, publica al menos el texto.
    const photoError = normalizeMetaError(String(photoData.error.message || ""));
    const photoErrorLower = photoError.toLowerCase();
    const shouldFallbackToText =
      photoErrorLower.includes("url pública válida") ||
      photoErrorLower.includes("imagen no tiene una url pública");

    if (shouldFallbackToText && options?.allowTextFallback !== false) {
      const textResult = await publishTextOnly();
      if (textResult.success) {
        return {
          success: true,
          postId: textResult.postId,
          error: "La imagen no era pública/válida y se publicó solo el texto en Facebook.",
        };
      }
    }

    return { success: false, error: photoError || "Error al publicar en Facebook" };
  } catch (error) {
    console.error("Error publishing to Facebook:", error);
    return { success: false, error: "Error al publicar en Facebook" };
  }
}

export async function publishScheduledPost(postId: string, userId?: string): Promise<{
  instagram?: PublishResult;
  facebook?: PublishResult;
}> {
  const whereClause = userId
    ? and(eq(scheduledPosts.id, postId), eq(scheduledPosts.userId, userId))
    : eq(scheduledPosts.id, postId);

  const [post] = await db
    .select()
    .from(scheduledPosts)
    .where(whereClause)
    .limit(1);

  if (!post) {
    return { instagram: { success: false, error: "Post no encontrado" } };
  }

  await db
    .update(scheduledPosts)
    .set({ status: "publishing", updatedAt: new Date() })
    .where(eq(scheduledPosts.id, postId));

  console.log("[Publish][start]", { postId, userId: userId || post.userId, platform: post.platform, status: post.status });

  const results: { instagram?: PublishResult; facebook?: PublishResult } = {};
  
  // Convert all media URLs to public URLs
  const originalMediaUrls = post.mediaUrls || [];
  const imageUrls = originalMediaUrls
    .map(url => getPublicMediaUrl(url))
    .filter((url): url is string => !!url);
  const firstImageUrl = imageUrls[0];
  const hasInvalidMedia = originalMediaUrls.length > 0 && imageUrls.length === 0;

  try {
    if (post.platform === "instagram" || post.platform === "both") {
      if (hasInvalidMedia) {
        results.instagram = {
          success: false,
          error: "URL de imagen no pública para Instagram. Usa una URL https pública (no data:, localhost o ruta interna).",
        };
      } else {
      // Instagram supports carousel with multiple images
        results.instagram = await publishToInstagram(post.userId, post.content, imageUrls);
      }
    }

    if (post.platform === "facebook" || post.platform === "both") {
      if (hasInvalidMedia) {
        if (post.platform === "both") {
          // Evitar publicación parcial inesperada cuando el usuario pidió ambas redes.
          results.facebook = {
            success: false,
            error: "Post en ambas redes cancelado: la imagen no es pública/válida para Meta.",
          };
        } else {
          // Si la imagen no es pública, igual intentamos publicar solo texto en Facebook.
          results.facebook = await publishToFacebook(post.userId, post.content, undefined);
          if (results.facebook.success) {
            results.facebook.error = "La imagen no era pública y se publicó solo texto en Facebook.";
          } else {
            results.facebook.error =
              results.facebook.error ||
              "No se pudo publicar en Facebook sin imagen.";
          }
        }
      } else {
      // Facebook only uses first image for now
        results.facebook = await publishToFacebook(
          post.userId,
          post.content,
          firstImageUrl,
          { allowTextFallback: post.platform !== "both" }
        );
      }
    }

    const anySuccessful = Boolean(results.instagram?.success || results.facebook?.success);
    const errors = [results.instagram?.error, results.facebook?.error]
      .filter(Boolean)
      .map((e) => normalizeMetaError(e)) as string[];
    const hasErrors = errors.length > 0;

    await db
      .update(scheduledPosts)
      .set({
        status: anySuccessful ? "published" : "failed",
        publishedAt: anySuccessful ? new Date() : null,
        instagramPostId: results.instagram?.postId || null,
        facebookPostId: results.facebook?.postId || null,
        errorMessage: !hasErrors
          ? null
          : anySuccessful
            ? `Publicado parcialmente: ${errors.join("; ")}`
            : errors.join("; "),
        updatedAt: new Date(),
      })
      .where(eq(scheduledPosts.id, postId));

    console.log("[Publish][done]", {
      postId,
      status: anySuccessful ? "published" : "failed",
      instagram: results.instagram,
      facebook: results.facebook,
    });

    return results;
  } catch (error) {
    console.error("Error publishing post:", error);
    await db
      .update(scheduledPosts)
      .set({
        status: "failed",
        errorMessage: "Error interno al publicar",
        updatedAt: new Date(),
      })
      .where(eq(scheduledPosts.id, postId));

    return { instagram: { success: false, error: "Error interno" } };
  }
}

export async function processPendingPosts(): Promise<void> {
  const now = new Date();

  const pendingPosts = await db
    .select()
    .from(scheduledPosts)
    .where(
      and(
        eq(scheduledPosts.status, "scheduled"),
        lte(scheduledPosts.scheduledAt, now)
      )
    );

  for (const post of pendingPosts) {
    console.log(`Processing scheduled post: ${post.id}`);
    await publishScheduledPost(post.id);
  }
}

export async function getUserPosts(userId: string): Promise<ScheduledPost[]> {
  return db
    .select()
    .from(scheduledPosts)
    .where(eq(scheduledPosts.userId, userId))
    .orderBy(scheduledPosts.createdAt);
}

export async function createPost(
  userId: string,
  data: {
    platform: "instagram" | "facebook" | "both";
    content: string;
    mediaUrls?: string[];
    scheduledAt?: Date;
  }
): Promise<ScheduledPost> {
  const [post] = await db
    .insert(scheduledPosts)
    .values({
      userId,
      platform: data.platform,
      content: data.content,
      mediaUrls: data.mediaUrls || [],
      scheduledAt: data.scheduledAt || null,
      status: data.scheduledAt ? "scheduled" : "draft",
    })
    .returning();

  return post;
}

export async function updatePost(
  postId: string,
  userId: string,
  data: Partial<{
    content: string;
    mediaUrls: string[];
    scheduledAt: Date | null;
    status: "draft" | "scheduled";
  }>
): Promise<ScheduledPost | null> {
  const [post] = await db
    .update(scheduledPosts)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(scheduledPosts.id, postId), eq(scheduledPosts.userId, userId)))
    .returning();

  return post || null;
}

export async function deletePost(postId: string, userId: string): Promise<boolean> {
  const result = await db
    .delete(scheduledPosts)
    .where(and(eq(scheduledPosts.id, postId), eq(scheduledPosts.userId, userId)));

  return true;
}
