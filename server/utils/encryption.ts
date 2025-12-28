import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 16;

function getKey(): Buffer {
  const envKey = process.env.TOKEN_ENCRYPTION_KEY;
  
  if (envKey) {
    const key = Buffer.from(envKey, "hex");
    if (key.length === 32) {
      return key;
    }
    return crypto.scryptSync(envKey, "redes-pro-salt", 32);
  }
  
  const dbUrl = process.env.DATABASE_URL || "default-fallback-key-not-secure";
  return crypto.scryptSync(dbUrl, "redes-pro-token-encryption", 32);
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
