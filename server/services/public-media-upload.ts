import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

type UploadStorage = "object_storage" | "wordpress" | "local";

interface PublicUploadInput {
  userId: string;
  safeFilename: string;
  originalName: string;
  mimeType: string;
  data: Buffer;
}

interface PublicUploadResult {
  url: string;
  storage: UploadStorage;
}

function getWordPressMediaConfig() {
  const baseUrl = (process.env.WP_MEDIA_BASE_URL || process.env.WC_STORE_URL || "").trim().replace(/\/+$/, "");
  const username = (process.env.WP_MEDIA_USERNAME || "").trim();
  const password = process.env.WP_MEDIA_PASSWORD || "";

  if (!baseUrl || !username || !password) {
    return null;
  }

  return { baseUrl, username, password };
}

async function uploadToWordPress(input: PublicUploadInput): Promise<PublicUploadResult> {
  const cfg = getWordPressMediaConfig();
  if (!cfg) {
    throw new Error("WordPress media credentials not configured");
  }

  const auth = Buffer.from(`${cfg.username}:${cfg.password}`).toString("base64");
  const endpoint = `${cfg.baseUrl}/wp-json/wp/v2/media`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": input.mimeType,
      "Content-Disposition": `attachment; filename="${input.safeFilename}"`,
    },
    body: new Uint8Array(input.data),
  });

  if (!response.ok) {
    const raw = await response.text();
    throw new Error(`WP media upload failed (${response.status}): ${raw.slice(0, 300)}`);
  }

  const payload = (await response.json()) as { source_url?: string };
  const sourceUrl = payload.source_url;
  if (!sourceUrl || !/^https?:\/\//i.test(sourceUrl)) {
    throw new Error("WP media upload succeeded but source_url is missing");
  }

  return { url: sourceUrl, storage: "wordpress" };
}

async function uploadToObjectStorage(input: PublicUploadInput): Promise<PublicUploadResult> {
  const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
  if (!bucketId) {
    throw new Error("DEFAULT_OBJECT_STORAGE_BUCKET_ID not configured");
  }

  const objectName = `uploads/${input.userId}/${input.safeFilename}`;
  const { objectStorageClient } = await import("../integrations/object-storage/objectStorage");
  const bucket = objectStorageClient.bucket(bucketId);
  const gcsFile = bucket.file(objectName);

  await gcsFile.save(input.data, {
    contentType: input.mimeType,
    metadata: {
      originalName: input.originalName,
      uploadedBy: input.userId,
      uploadedAt: new Date().toISOString(),
    },
  });

  return {
    url: `/objects/${objectName}`,
    storage: "object_storage",
  };
}

async function uploadToLocal(input: PublicUploadInput): Promise<PublicUploadResult> {
  const userDir = path.join(process.cwd(), "local-uploads", input.userId);
  await mkdir(userDir, { recursive: true });
  const diskPath = path.join(userDir, input.safeFilename);
  await writeFile(diskPath, input.data);
  return {
    url: `/local-uploads/${input.userId}/${input.safeFilename}`,
    storage: "local",
  };
}

export async function uploadPublicMedia(input: PublicUploadInput): Promise<PublicUploadResult> {
  try {
    return await uploadToObjectStorage(input);
  } catch (objectStorageError) {
    console.warn("[PublicUpload] Object storage unavailable, trying WordPress fallback:", objectStorageError);
  }

  try {
    return await uploadToWordPress(input);
  } catch (wpError) {
    console.warn("[PublicUpload] WordPress media upload failed, using local fallback:", wpError);
  }

  return uploadToLocal(input);
}
