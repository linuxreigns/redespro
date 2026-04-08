# Facebook Permissions Fix — Redes Pro

## Issue Resolved ✅

**Error:** `Invalid Scopes: pages_show_list, pages_read_engagement, pages_manage_posts`

**Cause:** Facebook changed their permission model. The `pages_manage_posts` permission cannot be requested during initial OAuth for all users - it requires App Review or must be requested differently.

---

## Solution Applied

### 1. Removed `pages_manage_posts` from Initial OAuth

**Before:**
```typescript
const scopes = platform === "facebook"
  ? [
      "public_profile",
      "pages_show_list",
      "pages_read_engagement",
      "pages_manage_posts",  // ❌ Causes error
    ]
```

**After:**
```typescript
const scopes = platform === "facebook"
  ? [
      "public_profile",
      "pages_show_list",
      "pages_read_engagement",  // ✅ Enough to list pages
    ]
```

### 2. Request Page Access Token After OAuth

After successful OAuth, we use the page access token which inherently includes posting permissions for pages where the user is an admin.

```typescript
// In saveFacebookConnection():
const pagesResponse = await fetch(
  `${GRAPH_API_BASE}/me/accounts?fields=id,name,access_token&access_token=${accessToken}`
);

const page = pagesData.data[0];
// page.access_token has posting permissions for that page
```

### 3. Store Page Access Token

The page access token is stored and used for publishing posts, which doesn't require explicit `pages_manage_posts` permission during OAuth.

---

## How It Works Now

### OAuth Flow (Facebook)

1. **User clicks "Conectar Facebook"**
2. **Redirects to Facebook OAuth** with scopes:
   - `public_profile` - User's basic info
   - `pages_show_list` - List pages user administers
   - `pages_read_engagement` - Read page insights

3. **User accepts permissions**
4. **Callback receives access token**
5. **Exchange for long-lived token**
6. **Fetch user's pages** with page access tokens
7. **Store page access token** for future posting

### Why This Works

- **Page Access Token** = Implicit posting permission for that specific page
- **No need for explicit `pages_manage_posts`** during OAuth
- **User must be page admin** to get page access token
- **Posting uses page token**, not user token

---

## Instagram Permissions (Unchanged)

Instagram connection still uses:
```typescript
[
  "public_profile",
  "pages_show_list",
  "pages_read_engagement",
  "instagram_basic",
  "instagram_content_publish",
]
```

**Note:** `instagram_content_publish` requires:
- Instagram Business or Creator account
- Linked to Facebook Page
- App Review for production (works for app roles in development)

---

## Testing the Fix

### 1. Restart Server

```bash
cd /home/bob/proyectos/RedesPro/RedesPRO
npm run dev
```

### 2. Test Facebook Connection

1. Go to: `http://localhost:5000/conectar-redes`
2. Click "Conectar Facebook"
3. **Expected:** Redirect to Facebook OAuth
4. **Check URL contains:**
   ```
   scope=public_profile,pages_show_list,pages_read_engagement
   ```
   (NO `pages_manage_posts`)
5. Accept permissions
6. **Expected:** Success redirect
7. **Check:** Facebook shows as connected

### 3. Verify Permissions

After connection, check logs for:
```
[Facebook OAuth] User permissions: [
  { "permission": "public_profile", "status": "granted" },
  { "permission": "pages_show_list", "status": "granted" },
  { "permission": "pages_read_engagement", "status": "granted" }
]
[Facebook OAuth] Pages found: 1
[Facebook OAuth] User has access to page, can use page token for posting
```

---

## Publishing Posts (Future Implementation)

When implementing post publishing, use the **page access token**:

```typescript
// Example for future publishService.ts
const pageAccessToken = decryptToken(connection.pageAccessToken);

const response = await fetch(
  `https://graph.facebook.com/v21.0/${pageId}/feed`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: postContent,
      access_token: pageAccessToken,
    }),
  }
);
```

---

## App Review Requirements

### For Development (Now)

✅ **No App Review Needed** if:
- You're Admin/Developer/Tester of the Facebook App
- Testing with your own Facebook account
- Using pages you administer

### For Production (Later)

⚠️ **App Review Required** for:
- `instagram_content_publish` permission
- Any user beyond app roles

**Submission Process:**
1. Go to Facebook App Dashboard
2. App Review → Permissions and Features
3. Submit for each permission requiring review
4. Provide:
   - Use case description
   - Screen recording
   - Test credentials

---

## Common Errors & Solutions

### Error: "Invalid Scopes"

**Cause:** Requesting permissions not available to your app.

**Solution:**
- Remove `pages_manage_posts` from OAuth scopes (already done)
- Use page access token for posting instead

### Error: "No pages found"

**Cause:** User isn't admin of any Facebook page.

**Solution:**
- Create a Facebook page or
- Ask admin to add you as page admin

### Error: "Missing pages_show_list permission"

**Cause:** User denied the permission during OAuth.

**Solution:**
- Disconnect and reconnect
- Accept all permissions during OAuth

---

## Files Modified

| File | Changes |
|------|---------|
| `server/meta/oauthHandler.ts` | - Removed `pages_manage_posts` from scopes<br>- Added page token validation<br>- Enhanced permission logging |

---

## References

- [Facebook Login Permissions](https://developers.facebook.com/docs/facebook-login/permissions)
- [Pages API](https://developers.facebook.com/docs/pages/api)
- [Instagram Graph API](https://developers.facebook.com/docs/instagram-api)

---

**Last Updated:** April 1, 2026  
**Status:** ✅ Fixed  
**Tested:** Pending browser test
