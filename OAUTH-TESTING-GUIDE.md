# OAuth Testing Guide — Redes Pro

## ✅ Server Status

**Server:** Running on `http://localhost:5000`  
**OAuth Routes:** ✅ Registered  
**Authentication:** ✅ Working (401 when not logged in)

---

## Testing the OAuth Flow

### Prerequisites

1. **Environment Variables Configured:**
   ```env
   META_APP_ID=your_app_id
   META_APP_SECRET=your_app_secret
   PUBLIC_DOMAIN=http://localhost:5000  # For local testing
   ```

2. **Facebook App Configured:**
   - Go to: https://developers.facebook.com/apps/
   - Select your app
   - Settings → Basic
   - Add these redirect URIs:
     ```
     http://localhost:5000/api/auth/instagram/callback
     http://localhost:5000/api/auth/facebook/callback
     https://redespro.app/api/auth/instagram/callback  # For production
     https://redespro.app/api/auth/facebook/callback   # For production
     ```

3. **User Roles:**
   - Add yourself as Admin/Developer/Tester in Facebook App
   - This bypasses App Review requirement during development

---

## Step-by-Step Testing

### 1. Start the Server

```bash
cd /home/bob/proyectos/RedesPro/RedesPRO
npm run dev
```

Expected output:
```
[Social Routes] Registering OAuth routes
[Social Routes] OAuth routes registered
> Ready on http://0.0.0.0:5000
```

### 2. Test Endpoints (Without Auth)

```bash
# Should return 401 (Unauthorized) - this is correct!
curl -I http://localhost:5000/api/auth/instagram/connect
curl -I http://localhost:5000/api/auth/facebook/connect
```

### 3. Test OAuth Flow (With Browser)

#### Step A: Login to the Application

1. Open: `http://localhost:5000/login`
2. Login with your credentials
3. Verify you reach the dashboard

#### Step B: Navigate to Connection Page

1. Go to: `http://localhost:5000/conectar-redes`
2. You should see:
   - Instagram connection card
   - Facebook connection card
   - Checklist of requirements

#### Step C: Connect Instagram

1. Click "Conectar Instagram"
2. **Expected:** Redirect to Facebook OAuth
3. **Check URL contains:**
   ```
   https://www.facebook.com/v21.0/dialog/oauth?
     client_id=YOUR_APP_ID
     &redirect_uri=http://localhost:5000/api/auth/instagram/callback
     &scope=public_profile,pages_show_list,pages_read_engagement,instagram_basic,instagram_content_publish
     &state=BASE64URL_ENCODED_STATE
     &response_type=code
   ```

4. **Accept permissions** on Facebook
5. **Expected:** Redirect back to `/conectar-redes?success=instagram`
6. **Check:** Instagram card shows as connected with username

#### Step D: Connect Facebook

1. Click "Conectar Facebook"
2. **Expected:** Redirect to Facebook OAuth
3. **Accept permissions**
4. **Expected:** Redirect back to `/conectar-redes?success=facebook`
5. **Check:** Facebook card shows as connected with page name

---

## Testing Error Scenarios

### 1. Access Denied

**Test:**
1. Click "Conectar Instagram"
2. Click "Cancel" on Facebook permissions dialog

**Expected:**
- Redirect to: `/conectar-redes?error=Permisos+denegados...`
- Toast message: "Permisos denegados. Por favor acepta los permisos para conectar tu cuenta."

### 2. No Facebook Pages

**Test:**
1. Use a Facebook account without any pages
2. Try to connect Instagram or Facebook

**Expected:**
- Error: "No se encontraron páginas de Facebook. Asegúrate de ser administrador de al menos una página."

### 3. No Instagram Business Account

**Test:**
1. Use a Facebook page without Instagram connected
2. Try to connect Instagram

**Expected:**
- Error: "No se encontró cuenta de Instagram. Asegúrate de tener una cuenta profesional vinculada a Facebook."

### 4. Expired State

**Test:**
1. Start OAuth flow
2. Wait 11 minutes without completing
3. Complete OAuth

**Expected:**
- Error: "La solicitud expiró. Por favor intenta de nuevo."

### 5. Missing Credentials

**Test:**
1. Temporarily remove `META_APP_ID` from .env
2. Restart server
3. Try to connect Instagram

**Expected:**
- Error: "Configuración incompleta. Contacta al administrador."

---

## Server Logs to Monitor

### Successful OAuth Flow

```
[Meta OAuth] getMetaAuthUrl called for path: /api/auth/instagram/connect
[Meta OAuth] Platform: instagram
[Meta OAuth] Redirect URI: http://localhost:5000/api/auth/instagram/callback
[Meta OAuth] Scopes requested: public_profile, pages_show_list, ...
[Meta OAuth] Saved oauthState to session for platform: instagram
[Meta OAuth] Redirecting to: https://www.facebook.com/v21.0/dialog/oauth...

[Meta OAuth] Callback received for path: /api/auth/instagram/callback
[Meta OAuth] Platform: instagram Code exists: true State exists: true
[Meta OAuth] User ID from session: user-123
[Meta OAuth] State decoded: { platform: 'instagram', nonce: '...', timestamp: ... }
[Meta OAuth] OAuth state mismatch - possible CSRF attack: false
[Meta OAuth] Using redirect URI: http://localhost:5000/api/auth/instagram/callback
[Meta OAuth] Exchanging code for token...
[Meta OAuth] Got short-lived token
[Meta OAuth] Exchanging for long-lived token...
[Meta OAuth] Got long-lived token, expires in: 5184000 seconds
[Meta OAuth] User info: John Doe
[Instagram OAuth] Saving connection for user: user-123
[Instagram OAuth] Pages found: 1
[Instagram OAuth] Found IG account: my_business_account ID: 123456789
[Instagram OAuth] Got page token for page: My Business Page
[Instagram OAuth] Connection saved successfully for user: user-123
[Meta OAuth] Connection saved successfully, redirecting to success page
```

### Error: Access Denied

```
[Meta OAuth] Callback received for path: /api/auth/instagram/callback
[Meta OAuth] Platform: instagram Code exists: false State exists: true
[Meta OAuth] Facebook OAuth error: access_denied The user cancelled the OAuth dialog
[Meta OAuth] Redirecting to: /conectar-redes?error=Permisos+denegados...
```

### Error: No Pages Found

```
[Instagram OAuth] Pages found: 0
[Instagram OAuth] No pages found
Error: No se encontraron páginas de Facebook conectadas
```

---

## Troubleshooting

### Issue: "redirect_uri_mismatch"

**Solution:**
1. Check Facebook App Settings → Basic
2. Add the exact redirect URI:
   ```
   http://localhost:5000/api/auth/instagram/callback
   ```
3. Or set `PUBLIC_DOMAIN=http://localhost:5000` in `.env`

### Issue: "Invalid scope"

**Solution:**
1. Go to Facebook App Dashboard
2. App Review → Permissions and Features
3. Add yourself as Admin/Developer/Tester
4. All permissions work for app roles without review

### Issue: "OAuth state mismatch"

**Solution:**
1. Check if session is working
2. Verify cookies are enabled
3. Try in a different browser
4. Clear browser cache and cookies

### Issue: "No session available"

**Solution:**
1. Make sure you're logged in
2. Check session middleware is configured
3. Verify `req.session` exists in OAuth flow

---

## Production Testing Checklist

Before deploying to production:

- [ ] Update Facebook App redirect URIs for production domain
- [ ] Set `PUBLIC_DOMAIN=https://redespro.app` in `.env`
- [ ] Test OAuth flow in production
- [ ] Submit app for review if needed
- [ ] Verify SSL certificate is valid
- [ ] Test with different user accounts
- [ ] Monitor logs for errors

---

## Success Criteria

OAuth is working correctly when:

1. ✅ Unauthenticated users get 401 on `/api/auth/*/connect`
2. ✅ Authenticated users redirect to Facebook OAuth
3. ✅ State parameter is URL-safe (base64url)
4. ✅ Platform is tracked in state
5. ✅ Token exchange succeeds
6. ✅ Long-lived token is obtained
7. ✅ Connection is saved to database
8. ✅ User is redirected to success page
9. ✅ Connection appears in UI
10. ✅ Error messages are user-friendly

---

**Last Tested:** April 1, 2026  
**Status:** ✅ OAuth Routes Working  
**Next Step:** Test with actual Facebook account
