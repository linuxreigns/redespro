import { db } from "../db";
import { socialConnections, scheduledPosts, ScheduledPost } from "../../shared/models/auth";
import { eq, and, lte } from "drizzle-orm";
import { decryptToken } from "../utils/encryption";

const GRAPH_API_VERSION = "v21.0";
const GRAPH_API_BASE = `https://graph.facebook.com/${GRAPH_API_VERSION}`;

// Convert relative URLs to absolute public URLs for Meta API
function getPublicMediaUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  
  // If already an absolute URL, return as-is
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  
  // Convert relative URL to absolute using the public domain
  // Priority: PUBLIC_DOMAIN (production) > REPLIT_DEV_DOMAIN (development)
  const domain = process.env.PUBLIC_DOMAIN || process.env.REPLIT_DEV_DOMAIN || "redespro.linuxreigns.com";
  const protocol = "https";
  
  // Ensure URL starts with /
  const path = url.startsWith("/") ? url : `/${url}`;
  
  console.log(`[PublishService] Converting media URL: ${url} -> ${protocol}://${domain}${path}`);
  
  return `${protocol}://${domain}${path}`;
}

interface PublishResult {
  success: boolean;
  postId?: string;
  error?: string;
}

export async function publishToInstagram(
  userId: string,
  caption: string,
  imageUrl?: string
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

    if (imageUrl) {
      console.log(`[Instagram] Creating container with image: ${imageUrl}`);
      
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
      console.log(`[Instagram] Container response:`, JSON.stringify(containerData));

      if (containerData.error) {
        console.error(`[Instagram] Container error:`, containerData.error);
        return { success: false, error: containerData.error.message };
      }

      const containerId = containerData.id;
      
      if (!containerId) {
        console.error(`[Instagram] No container ID returned`);
        return { success: false, error: "Instagram no pudo procesar la imagen. Verifica que sea JPEG o PNG." };
      }

      // Wait for container to be ready (Instagram processes asynchronously)
      let containerStatus = "IN_PROGRESS";
      let attempts = 0;
      const maxAttempts = 10;
      
      while (containerStatus === "IN_PROGRESS" && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
        
        const statusResponse = await fetch(
          `${GRAPH_API_BASE}/${containerId}?fields=status_code&access_token=${accessToken}`
        );
        const statusData = await statusResponse.json();
        console.log(`[Instagram] Container status (attempt ${attempts + 1}):`, statusData);
        
        containerStatus = statusData.status_code || "FINISHED";
        attempts++;
      }
      
      if (containerStatus === "ERROR") {
        return { success: false, error: "Instagram no pudo procesar la imagen" };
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
      console.log(`[Instagram] Publish response:`, JSON.stringify(publishData));

      if (publishData.error) {
        return { success: false, error: publishData.error.message };
      }

      return { success: true, postId: publishData.id };
    } else {
      return { success: false, error: "Instagram requiere una imagen. Agrega una imagen desde la galería de medios." };
    }
  } catch (error) {
    console.error("Error publishing to Instagram:", error);
    return { success: false, error: "Error al publicar en Instagram" };
  }
}

export async function publishToFacebook(
  userId: string,
  message: string,
  imageUrl?: string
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

    const endpoint = imageUrl
      ? `${GRAPH_API_BASE}/${pageId}/photos`
      : `${GRAPH_API_BASE}/${pageId}/feed`;

    const body = imageUrl
      ? { url: imageUrl, message, access_token: accessToken }
      : { message, access_token: accessToken };

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (data.error) {
      return { success: false, error: data.error.message };
    }

    return { success: true, postId: data.id || data.post_id };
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

  const results: { instagram?: PublishResult; facebook?: PublishResult } = {};
  const imageUrl = getPublicMediaUrl(post.mediaUrls?.[0]);

  try {
    if (post.platform === "instagram" || post.platform === "both") {
      results.instagram = await publishToInstagram(post.userId, post.content, imageUrl);
    }

    if (post.platform === "facebook" || post.platform === "both") {
      results.facebook = await publishToFacebook(post.userId, post.content, imageUrl);
    }

    const allSuccessful =
      (!results.instagram || results.instagram.success) &&
      (!results.facebook || results.facebook.success);

    await db
      .update(scheduledPosts)
      .set({
        status: allSuccessful ? "published" : "failed",
        publishedAt: allSuccessful ? new Date() : null,
        instagramPostId: results.instagram?.postId || null,
        facebookPostId: results.facebook?.postId || null,
        errorMessage: allSuccessful
          ? null
          : [results.instagram?.error, results.facebook?.error]
              .filter(Boolean)
              .join("; "),
        updatedAt: new Date(),
      })
      .where(eq(scheduledPosts.id, postId));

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
