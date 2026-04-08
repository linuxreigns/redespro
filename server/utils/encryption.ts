import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 16;

/**
 * Get encryption key from environment variable
 * Must be a 64-character hexadecimal string (32 bytes for AES-256)
 * Generate with: openssl rand -hex 32
 */
function getKey(): Buffer {
  const envKey = process.env.TOKEN_ENCRYPTION_KEY;

  if (!envKey) {
    throw new Error(
      "TOKEN_ENCRYPTION_KEY environment variable is required. " +
      "Generate a secure 64-character hex key using: openssl rand -hex 32"
    );
  }

  // Validate it's a proper 64-character hex string
  if (!/^[0-9a-fA-F]{64}$/.test(envKey)) {
    throw new Error(
      "TOKEN_ENCRYPTION_KEY must be a 64-character hexadecimal string. " +
      `Current length: ${envKey.length} chars. ` +
      "Generate a valid key using: openssl rand -hex 32"
    );
  }

  return Buffer.from(envKey, "hex");
}

export function encryptToken(token: string): string {
  if (!token) return token;
  
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = getKey();
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(token, "utf8", "hex");
  encrypted += cipher.final("hex");
  
  const authTag = cipher.getAuthTag();
  
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted}`;
}

export function decryptToken(encryptedToken: string): string {
  if (!encryptedToken) return encryptedToken;
  
  if (!encryptedToken.includes(":")) {
    return encryptedToken;
  }
  
  try {
    const [ivHex, authTagHex, encrypted] = encryptedToken.split(":");
    
    if (!ivHex || !authTagHex || !encrypted) {
      return encryptedToken;
    }
    
    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");
    const key = getKey();
    
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted, "hex", "utf8");
    decrypted += decipher.final("utf8");
    
    return decrypted;
  } catch (error) {
    console.error("Failed to decrypt token, returning as-is:", error);
    return encryptedToken;
  }
}
