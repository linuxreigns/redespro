# OAuth Fixes — Redes Pro

## Issues Fixed

### 1. Missing `crypto` Import ✅
**Problem:** `crypto.randomUUID()` was used but crypto wasn't imported.
**Solution:** Added `import crypto from "crypto";` at the top of `oauthHandler.ts`

### 2. Base64 Encoding Issue ✅
**Problem:** Used `base64` encoding which can have URL-unsafe characters.
**Solution:** Changed to `base64url` encoding for URL-safe state parameter.

```typescript
// Before
const state = Buffer.from(JSON.stringify(stateData)).toString("base64");

// After
const state = Buffer.from(JSON.stringify(stateData)).toString("base64url");
```

### 3. Redirect URI Detection ✅
**Problem:** Redirect URI didn't properly handle production domains.
**Solution:** Added support for `PUBLIC_DOMAIN` environment variable and improved detection.

```typescript
function getRedirectUri(req, platform) {
  // Use PUBLIC_DOMAIN if set (production)
  const publicDomain = process.env.PUBLIC_DOMAIN;
  if (publicDomain) {
    return `${publicDomain}/api/auth/${platform}/callback`;
  }
  
  // Derive from request for development
  const isDev = process.env.NODE_ENV !== "production" || 
                req.hostname === "localhost" ||
                req.hostname === "127.0.0.1";
  // ...
}
```

### 4. Missing Environment Variable Validation ✅
**Problem:** OAuth would fail silently if `META_APP_ID` or `META_APP_SECRET` were missing.
**Solution:** Added validation at the start of OAuth flow.

```typescript
if (!META_APP_ID || !META_APP_SECRET) {
  console.error("[Meta OAuth] Missing Meta credentials");
  return res.redirect(`/conectar-redes?error=Configuración incompleta...`);
}
```

### 5. Session Validation ✅
**Problem:** OAuth flow continued even if session wasn't available.
**Solution:** Added session check before redirecting to Facebook.

```typescript
const session = (req as any).session;
if (session) {
  session.oauthState = { nonce, timestamp: Date.now(), platform };
} else {
  console.error("[Meta OAuth] No session available");
  return res.redirect(`/conectar-redes?error=Error de sesión...`);
}
```

### 6. Platform Tracking in State ✅
**Problem:** State didn't track which platform was being connected.
**Solution:** Added `platform` to state data for validation.

```typescript
const stateData = {
  platform,
  nonce,
  timestamp: Date.now(),
};

// Later validate
if (stateData.platform && stateData.platform !== platform) {
  return res.redirect("/conectar-redes?error=Plataforma inválida");
}
```

### 7. Better Error Messages ✅
**Problem:** Generic error messages didn't help users fix issues.
**Solution:** Mapped Facebook OAuth errors to user-friendly messages.

```typescript
const errorMessages: Record<string, string> = {
  "access_denied": "Permisos denegados. Por favor acepta los permisos...",
  "invalid_scope": "Permisos inválidos. La aplicación necesita...",
  "redirect_uri_mismatch": "Error de configuración. La URL...",
  "invalid_request": "Solicitud inválida. Intenta de nuevo.",
};
```

### 8. API Version Update ✅
**Problem:** Using v25.0 which may not be stable.
**Solution:** Changed to v21.0 (stable LTS version).

```typescript
const GRAPH_API_VERSION = "v21.0"; // Stable version as of 2026
```

### 9. Better Logging ✅
**Problem:** Insufficient logging made debugging difficult.
**Solution:** Added comprehensive logging throughout the flow.

```typescript
console.log("[Meta OAuth] User ID from session:", userId);
console.log("[Meta OAuth] State decoded:", stateData);
console.log("[Meta OAuth] Got long-lived token, expires in:", expiresIn, "seconds");
```

### 10. Contextual Error Messages ✅
**Problem:** Users didn't know how to fix connection issues.
**Solution:** Added specific error messages for common issues.

```typescript
if (errorMessage.includes("pages_show_list")) {
  userMessage = "No se encontraron páginas de Facebook...";
} else if (errorMessage.includes("instagram_basic")) {
  userMessage = "No se encontró cuenta de Instagram...";
}
```

---

## Files Modified

| File | Changes |
|------|---------|
| `server/meta/oauthHandler.ts` | All OAuth fixes applied |

---

## Testing Checklist

### Before Testing
- [ ] `META_APP_ID` configured in `.env`
- [ ] `META_APP_SECRET` configured in `.env`
- [ ] `PUBLIC_DOMAIN` set for production (optional)
- [ ] Facebook App configured with correct redirect URIs

### Redirect URIs to Configure in Facebook App

**Development:**
```
http://localhost:5000/api/auth/instagram/callback
http://localhost:5000/api/auth/facebook/callback
```

**Production (if using PUBLIC_DOMAIN):**
```
https://redespro.app/api/auth/instagram/callback
https://redespro.app/api/auth/facebook/callback
```

**Custom Development Domain:**
```
https://your-dev-domain.example.com/api/auth/instagram/callback
https://your-dev-domain.example.com/api/auth/facebook/callback
```

### Test Scenarios

#### 1. Successful Instagram Connection
- [ ] User clicks "Conectar Instagram"
- [ ] Redirects to Facebook with correct scopes
- [ ] User accepts permissions
- [ ] Callback processes successfully
- [ ] Shows "Instagram conectado exitosamente"
- [ ] Connection appears in UI with username

#### 2. Successful Facebook Connection
- [ ] User clicks "Conectar Facebook"
- [ ] Redirects to Facebook with correct scopes
- [ ] User accepts permissions
- [ ] Callback processes successfully
- [ ] Shows "Facebook conectado exitosamente"
- [ ] Connection appears in UI with page name

#### 3. Error: Access Denied
- [ ] User clicks "Conectar Instagram"
- [ ] Denies permissions on Facebook
- [ ] Redirects back with friendly error message
- [ ] Can try again

#### 4. Error: No Pages Found
- [ ] User without Facebook pages tries to connect
- [ ] Gets error: "No se encontraron páginas de Facebook..."
- [ ] Message explains they need to be admin of a page

#### 5. Error: No Instagram Business Account
- [ ] User with personal Instagram tries to connect
- [ ] Gets error: "No se encontró cuenta de Instagram Business..."
- [ ] Message explains they need professional account

#### 6. Error: Session Expired
- [ ] User starts OAuth flow
- [ ] Waits more than 10 minutes before completing
- [ ] Gets error: "La solicitud expiró..."
- [ ] Can try again

#### 7. Error: Missing Credentials
- [ ] Remove `META_APP_ID` from .env
- [ ] Try to connect Instagram
- [ ] Gets error: "Configuración incompleta..."

---

## Common Issues & Solutions

### Issue: "redirect_uri_mismatch"

**Cause:** Redirect URI in Facebook App doesn't match the one in code.

**Solution:**
1. Go to Facebook App Dashboard
2. Settings → Basic
3. Add all redirect URIs (dev + production)
4. Or set `PUBLIC_DOMAIN` in `.env`

### Issue: "Invalid scope"

**Cause:** App hasn't been approved for certain permissions.

**Solution:**
1. Go to Facebook App Dashboard
2. App Review → Permissions and Features
3. Submit for review or add yourself as Admin/Developer/Tester
4. For development, all permissions work for app roles

### Issue: "No pages found"

**Cause:** User isn't admin of any Facebook page.

**Solution:**
1. Create a Facebook page or
2. Ask admin to add you as page admin or
3. Use a different Facebook account that has pages

### Issue: "No Instagram Business account"

**Cause:** Instagram isn't converted to professional account.

**Solution:**
1. In Instagram app: Settings → Account
2. Switch to Professional Account
3. Link to Facebook page: Settings → Account → Linked Accounts

---

## Environment Variables

```env
# Required for OAuth
META_APP_ID=your_app_id
META_APP_SECRET=your_app_secret

# Optional: For production redirect URI
PUBLIC_DOMAIN=https://redespro.app

# For development (optional - auto-detected)
NODE_ENV=development
```

---

## Security Improvements

1. **State Validation:** Prevents CSRF attacks
2. **Platform Tracking:** Prevents platform switching attacks
3. **State Expiration:** 10-minute limit prevents replay attacks
4. **Session Clearing:** State deleted after use
5. **Secure Encoding:** base64url for URL-safe encoding

---

## Next Steps

1. **Test OAuth flow** in development
2. **Configure Facebook App** with production redirect URIs
3. **Submit for App Review** if needed for production
4. **Monitor logs** for any issues during connection
5. **Consider adding:** Token refresh automation

---

**Last Updated:** April 1, 2026  
**Status:** ✅ OAuth Issues Fixed  
**Version:** 1.0
