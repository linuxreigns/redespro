# Instagram Graph API Integration Guide

## Overview

Redes Pro uses the **Instagram Graph API** (via Facebook Login for Business) to enable AI agents to:
- ✅ Publish content automatically (`instagram_content_publish`)
- ✅ Read insights and metrics (`instagram_manage_insights`)
- ✅ Access basic profile information (`instagram_basic`)

**Important:** This integration uses the Instagram **Graph API**, NOT the Instagram Basic Display API. The Graph API is for Business/Creator accounts and provides publishing and insights capabilities.

---

## Meta App Configuration

### App Details
- **App ID:** `26255015757458540`
- **Graph API Version:** `v21.0`
- **Redirect URI:** `http://localhost:5000/api/auth/instagram/callback`

### Required Permissions (Scopes)

| Scope | Purpose |
|-------|---------|
| `public_profile` | Basic Facebook profile |
| `pages_show_list` | List Facebook Pages user manages |
| `pages_read_engagement` | Read Page engagement metrics |
| `instagram_basic` | Read Instagram Business profile |
| `instagram_content_publish` | **Publish content to Instagram** |
| `instagram_manage_insights` | **Access Instagram metrics** |

---

## OAuth 2.0 Flow

### Step 1: User Clicks Connect Button

**Frontend Component:** `components/connect-instagram-button.tsx`

```typescript
const oauthUrl = new URL(`https://www.facebook.com/v21.0/dialog/oauth`);
oauthUrl.searchParams.set("client_id", "26255015757458540");
oauthUrl.searchParams.set("redirect_uri", "http://localhost:5000/api/auth/instagram/callback");
oauthUrl.searchParams.set("scope", "public_profile,pages_show_list,pages_read_engagement,instagram_basic,instagram_content_publish,instagram_manage_insights");
oauthUrl.searchParams.set("response_type", "code");

window.location.href = oauthUrl.toString();
```

**Result:** User is redirected to Facebook's OAuth dialog where they grant permissions.

---

### Step 2: Facebook Redirects to Callback

After user grants permissions, Facebook redirects to:

```
GET /api/auth/instagram/callback?code={AUTH_CODE}&state={STATE}
```

**Backend Handler:** `server/meta/oauthHandler.ts` → `handleMetaCallback()`

---

### Step 3: Exchange Authorization Code for Short-Lived Token

**Endpoint:** `server/meta/oauthHandler.ts:130`

```typescript
const tokenResponse = await fetch(
  `${GRAPH_API_BASE}/oauth/access_token?` + new URLSearchParams({
    client_id: META_APP_ID,
    client_secret: META_APP_SECRET,
    redirect_uri: redirectUri,
    code: code as string
  })
);

const tokenData = await tokenResponse.json();
const shortLivedToken = tokenData.access_token;
// Example: EAABsbCS1iHgBO7ZCxqZB8kZCZCqZCZCqZCZCqZCZCqZCZCqZCZCqZC
```

**Response:**
```json
{
  "access_token": "EAABsbCS1iHgBO7ZCxqZB8kZCZCqZCZCqZCZCqZCZCqZCZCqZCZCqZC",
  "token_type": "bearer",
  "expires_in": 5184000
}
```

---

### Step 4: Exchange for Long-Lived Token (60 Days)

**Endpoint:** `server/meta/oauthHandler.ts:144`

```typescript
const longLivedResponse = await fetch(
  `${GRAPH_API_BASE}/oauth/access_token?` + new URLSearchParams({
    grant_type: "fb_exchange_token",
    client_id: META_APP_ID,
    client_secret: META_APP_SECRET,
    fb_exchange_token: shortLivedToken
  })
);

const longLivedData = await longLivedResponse.json();
const accessToken = longLivedData.access_token;
const expiresIn = longLivedData.expires_in || 5184000; // 60 days in seconds
```

**Long-Lived Token Response:**
```json
{
  "access_token": "EAABsbCS1iHgBO7ZCxqZB8kZCZCqZCZCqZCZCqZCZCqZCZCqZCZCqZC_LONG_LIVED",
  "token_type": "bearer",
  "expires_in": 5184000
}
```

---

### Step 5: Get Instagram Business Account ID

**This is the critical step** to obtain the `instagram_business_account_id`.

**Endpoint:** `server/meta/oauthHandler.ts:234` (`saveInstagramConnection()`)

```typescript
// Step 5a: Get user's Facebook Pages with Instagram Business accounts
const pagesResponse = await fetch(
  `${GRAPH_API_BASE}/me/accounts?fields=id,name,instagram_business_account{id,username}&access_token=${accessToken}`
);

const pagesData = await pagesResponse.json();
// pagesData.data = [
//   {
//     id: "123456789",
//     name: "My Business Page",
//     instagram_business_account: {
//       id: "17841405309211844",  // ← This is the Instagram Business Account ID
//       username: "my_business_ig"
//     }
//   }
// ]

// Step 5b: Find the page with Instagram connected
const pageWithInstagram = pagesData.data.find(
  (page: any) => page.instagram_business_account
);

const igAccount = pageWithInstagram.instagram_business_account;
// igAccount.id = "17841405309211844" ← Instagram Business Account ID
// igAccount.username = "my_business_ig"

// Step 5c: Get Page Access Token (needed for publishing)
const pageTokenResponse = await fetch(
  `${GRAPH_API_BASE}/${pageWithInstagram.id}?fields=access_token&access_token=${accessToken}`
);

const pageTokenData = await pageTokenResponse.json();
// pageTokenData.access_token = "EAABsbCS1iHgBO_PAGE_ACCESS_TOKEN"
```

**Key Insight:** The Instagram Business Account ID is obtained from the `instagram_business_account` field when querying Facebook Pages. This is why users must:
1. Have an Instagram **Business** or **Creator** account
2. Have it **linked to a Facebook Page**
3. Be an **admin** of that Facebook Page

---

### Step 6: Save Connection to Database

**Endpoint:** `server/meta/oauthHandler.ts:267`

```typescript
const connectionData = {
  userId,
  platform: "instagram" as const,
  platformUserId: igAccount.id,  // Instagram Business Account ID
  platformUsername: igAccount.username,
  accessToken: encryptToken(accessToken),  // Encrypted with AES-256-GCM
  accessTokenExpiresAt: expiresAt,  // 60 days from now
  pageId: pageWithInstagram.id,  // Facebook Page ID
  pageName: pageWithInstagram.name,
  pageAccessToken: encryptToken(pageTokenData.access_token),  // Encrypted
  metadata: { fbUserId: fbUser.id, fbUserName: fbUser.name },
  updatedAt: new Date(),
};

// Save to database (Drizzle ORM)
if (existing.length > 0) {
  await db.update(socialConnections)
    .set(connectionData)
    .where(eq(socialConnections.id, existing[0].id));
} else {
  await db.insert(socialConnections).values(connectionData);
}
```

**Database Table:** `social_connections`

| Column | Value |
|--------|-------|
| `userId` | User's ID in Redes Pro |
| `platform` | `"instagram"` |
| `platformUserId` | Instagram Business Account ID (e.g., `17841405309211844`) |
| `platformUsername` | Instagram username (e.g., `my_business_ig`) |
| `accessToken` | **Encrypted** long-lived token (60 days) |
| `accessTokenExpiresAt` | Token expiration date |
| `pageId` | Facebook Page ID |
| `pageName` | Facebook Page name |
| `pageAccessToken` | **Encrypted** page access token |

---

## Security: Token Storage

### Encryption at Rest

**File:** `server/utils/encryption.ts`

```typescript
import crypto from "crypto";

const ENCRYPTION_KEY = process.env.TOKEN_ENCRYPTION_KEY!; // 64-char hex key

export function encryptToken(token: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv("aes-256-gcm", Buffer.from(ENCRYPTION_KEY, "hex"), iv);
  
  let encrypted = cipher.update(token, "utf8", "hex");
  encrypted += cipher.final("hex");
  
  const authTag = cipher.getAuthTag().toString("hex");
  
  // Return: iv:encrypted:authTag
  return `${iv.toString("hex")}:${encrypted}:${authTag}`;
}

export function decryptToken(encryptedToken: string): string {
  const [ivHex, encrypted, authTagHex] = encryptedToken.split(":");
  
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    Buffer.from(ENCRYPTION_KEY, "hex"),
    Buffer.from(ivHex, "hex")
  );
  
  decipher.setAuthTag(Buffer.from(authTagHex, "hex"));
  
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");
  
  return decrypted;
}
```

### Security Best Practices

| Practice | Implementation |
|----------|----------------|
| **Encryption at rest** | AES-256-GCM encryption before storing in DB |
| **Environment variables** | `TOKEN_ENCRYPTION_KEY` stored in `.env` (never committed) |
| **Token expiration** | Automatically tracked via `accessTokenExpiresAt` |
| **CSRF protection** | OAuth state parameter validated |
| **Session validation** | User must be authenticated before OAuth flow |
| **No logging** | Tokens never logged to console or files |

### Environment Variables Required

```env
# .env (never commit this file)
META_APP_ID=26255015757458540
META_APP_SECRET=your_app_secret_from_meta_dashboard
TOKEN_ENCRYPTION_KEY=your_64_character_hex_key
DATABASE_URL=postgresql://user:pass@localhost:5432/redespro
```

**Generate encryption key:**
```bash
openssl rand -hex 32
# Output: 64-character hex string
```

---

## API Endpoints Summary

### OAuth Flow Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/auth/instagram/connect` | Start OAuth flow |
| GET | `/api/auth/instagram/callback` | Handle OAuth callback |
| GET | `/api/auth/facebook/connect` | Start Facebook OAuth |
| GET | `/api/auth/facebook/callback` | Handle Facebook callback |

### Connection Management Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/social/connections` | Get all connected accounts |
| DELETE | `/api/social/instagram/disconnect` | Disconnect Instagram |
| DELETE | `/api/social/facebook/disconnect` | Disconnect Facebook |
| POST | `/api/social/instagram/refresh` | Refresh Instagram token |
| POST | `/api/social/facebook/refresh` | Refresh Facebook token |

### Insights Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/social/insights` | Get metrics from all platforms |
| GET | `/api/social/history` | Get historical metrics |
| POST | `/api/social/snapshot` | Save current metrics snapshot |

---

## Testing the Flow

### 1. Start the Development Server

```bash
npm run dev
# Server runs on http://localhost:5000
```

### 2. Navigate to Connection Page

```
http://localhost:5000/conectar-redes
```

### 3. Click "Conectar Instagram"

- Redirects to Facebook OAuth dialog
- Grant permissions
- Redirects back to `/conectar-redes?success=instagram`

### 4. Verify Connection

Check database:
```sql
SELECT 
  id, 
  platform, 
  platform_username, 
  page_name, 
  connected_at, 
  access_token_expires_at 
FROM social_connections 
WHERE platform = 'instagram';
```

### 5. Test Token Decryption

```typescript
// In server console or test script
import { decryptToken } from "./utils/encryption";
import { db } from "./db";
import { socialConnections } from "../shared/models/auth";
import { eq } from "drizzle-orm";

const conn = await db.select()
  .from(socialConnections)
  .where(eq(socialConnections.platform, "instagram"))
  .limit(1);

const decryptedToken = decryptToken(conn[0].accessToken);
console.log("Decrypted token (first 20 chars):", decryptedToken.substring(0, 20));
```

---

## Troubleshooting

### Error: "No se encontraron páginas de Facebook"

**Cause:** User has no Facebook Pages or missing `pages_show_list` permission.

**Solution:**
1. Create a Facebook Page (facebook.com/pages/create)
2. Re-connect with proper permissions

---

### Error: "No se encontró cuenta de Instagram Business"

**Cause:** Instagram account is not a Business/Creator account or not linked to a Facebook Page.

**Solution:**
1. Convert Instagram to Business: Settings → Account → Switch to Professional Account
2. Link to Facebook Page: Settings → Account → Linked Facebook Page

---

### Error: "redirect_uri_mismatch"

**Cause:** Redirect URI in Meta App Dashboard doesn't match the callback URL.

**Solution:**
1. Go to [Meta App Dashboard](https://developers.facebook.com/apps/)
2. Select your app (ID: `26255015757458540`)
3. Go to Products → Facebook Login → Settings
4. Add `http://localhost:5000/api/auth/instagram/callback` to "Valid OAuth Redirect URIs"

---

### Error: "Token expired"

**Cause:** Long-lived tokens expire after 60 days.

**Solution:**
- Use the refresh endpoint: `POST /api/social/instagram/refresh`
- Or re-connect via OAuth flow

---

## References

- [Instagram Graph API Documentation](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api)
- [Facebook Login for Business](https://developers.facebook.com/docs/facebook-login/)
- [Instagram Content Publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing-api)
- [Instagram Insights](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/insights)
- [Access Token Management](https://developers.facebook.com/docs/facebook-login/guides/access-tokens)

---

**Last Updated:** April 1, 2026  
**Graph API Version:** v21.0  
**App ID:** 26255015757458540
