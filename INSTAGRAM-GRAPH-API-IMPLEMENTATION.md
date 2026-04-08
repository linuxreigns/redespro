# Instagram Graph API v21.0 - Implementación Completa

**Redes Pro Platform**  
**Meta App ID:** 26255015757458540  
**Fecha:** 1 de abril de 2026

---

## 📋 CONFIGURACIÓN DEL .ENV

### Variables Requeridas

```env
# =============================================================================
# META (FACEBOOK/INSTAGRAM) GRAPH API
# Get from: https://developers.facebook.com/apps/26255015757458540/
# =============================================================================

# Tu App ID de Facebook
META_APP_ID=26255015757458540

# Tu App Secret de Facebook (desde Meta App Dashboard)
META_APP_SECRET=ca9ec87e11b3147313b5f13b6fe77e15

# Clave de encriptación para tokens (64 caracteres hex)
# Generar con: openssl rand -hex 32
TOKEN_ENCRYPTION_KEY=217635c0a60eb4f58474cebc582e7c5aafd7a34f1510e1d77e8b0c508974dc52

# Dominio público para producción (opcional para localhost)
PUBLIC_DOMAIN=

# Puerto del servidor
PORT=5000
NODE_ENV=development
```

### ⚠️ Importante sobre los Nombres de Variables

| Variable | Propósito | Requerida |
|----------|-----------|-----------|
| `META_APP_ID` | App ID de Meta | ✅ Sí |
| `META_APP_SECRET` | App Secret de Meta | ✅ Sí |
| `TOKEN_ENCRYPTION_KEY` | Encriptación AES-256-GCM | ✅ Sí |
| ~~`FACEBOOK_APP_ID`~~ | ❌ No usar | Usar `META_APP_ID` |
| ~~`INSTAGRAM_APP_ID`~~ | ❌ No usar | Usar `META_APP_ID` |

---

## 🔗 FLUJO DE AUTENTICACIÓN COMPLETO

### Paso 1: Frontend - Botón de Conexión

**Archivo:** `components/connect-social-buttons.tsx`

```typescript
export function ConnectInstagramButton() {
  const handleConnect = () => {
    const oauthUrl = new URL("https://www.facebook.com/v21.0/dialog/oauth");
    
    // App ID
    oauthUrl.searchParams.set("client_id", "26255015757458540");
    
    // Redirect URI - DEBE coincidir con Meta App Dashboard
    oauthUrl.searchParams.set(
      "redirect_uri",
      "http://localhost:5000/api/social/instagram/callback"
    );
    
    // SCOPES EXACTOS - comma separated, NO spaces
    oauthUrl.searchParams.set(
      "scope",
      "public_profile,instagram_basic,instagram_content_publish,instagram_manage_insights,pages_show_list,pages_read_engagement"
    );
    
    oauthUrl.searchParams.set("response_type", "code");
    
    window.location.href = oauthUrl.toString();
  };
  
  return <Button onClick={handleConnect}>Conectar Instagram</Button>;
}
```

### URL de Autorización Generada

```
https://www.facebook.com/v21.0/dialog/oauth?
  client_id=26255015757458540&
  redirect_uri=http://localhost:5000/api/social/instagram/callback&
  scope=public_profile,instagram_basic,instagram_content_publish,instagram_manage_insights,pages_show_list,pages_read_engagement&
  response_type=code
```

---

### Paso 2: Backend - Callback Handler

**Archivo:** `server/meta/oauthHandler.ts`

#### 2.1 Intercambio de Code por Short-lived Token

```typescript
// Exchange authorization code for short-lived access token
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
// Ejemplo: EAABsbCS1iHgBO7ZCxqZB8kZCZCqZCZCqZCZCqZCZCqZCZCqZCZCqZC
```

**Response de Meta:**
```json
{
  "access_token": "EAABsbCS1iHgBO7ZCxqZB8kZCZCqZCZCqZCZCqZCZCqZCZCqZCZCqZC",
  "token_type": "bearer",
  "expires_in": 5184000
}
```

---

#### 2.2 Intercambio por Long-lived Token (60 días)

```typescript
// Exchange short-lived token for long-lived token (60 days)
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
const expiresIn = longLivedData.expires_in || 5184000; // 60 días
```

**Response de Meta:**
```json
{
  "access_token": "EAABsbCS1iHgBO_LONG_LIVED_TOKEN_60_DAYS",
  "token_type": "bearer",
  "expires_in": 5184000
}
```

---

#### 2.3 Obtener Páginas de Facebook

```typescript
// Get user's Facebook Pages
const pagesResponse = await fetch(
  `${GRAPH_API_BASE}/me/accounts?fields=id,name,instagram_business_account{id,username}&access_token=${accessToken}`
);

const pagesData = await pagesResponse.json();
// pagesData.data = [
//   {
//     id: "123456789",
//     name: "Mi Página de Negocio",
//     instagram_business_account: {
//       id: "17841405309211844",  // ← Instagram Business Account ID
//       username: "mi_negocio_ig"
//     }
//   }
// ]
```

---

#### 2.4 Obtener Instagram Business Account

```typescript
// Find page with Instagram Business account
const pageWithInstagram = pagesData.data.find(
  (page: any) => page.instagram_business_account
);

if (!pageWithInstagram) {
  throw new Error(
    "No se encontró cuenta de Instagram Business conectada a una página de Facebook"
  );
}

const igAccount = pageWithInstagram.instagram_business_account;
// igAccount.id = "17841405309211844" ← Instagram Business Account ID
// igAccount.username = "mi_negocio_ig"
```

---

#### 2.5 Obtener Page Access Token

```typescript
// Get Page Access Token (required for publishing)
const pageTokenResponse = await fetch(
  `${GRAPH_API_BASE}/${pageWithInstagram.id}?fields=access_token&access_token=${accessToken}`
);

const pageTokenData = await pageTokenResponse.json();
// pageTokenData.access_token = "EAABsbCS1iHgBO_PAGE_ACCESS_TOKEN"
```

---

#### 2.6 Guardar Conexión en Base de Datos

```typescript
const expiresAt = new Date(Date.now() + expiresIn * 1000);

const connectionData = {
  userId,
  platform: "instagram" as const,
  platformUserId: igAccount.id,  // Instagram Business Account ID
  platformUsername: igAccount.username,
  accessToken: encryptToken(accessToken),  // Encriptado con AES-256-GCM
  accessTokenExpiresAt: expiresAt,
  pageId: pageWithInstagram.id,  // Facebook Page ID
  pageName: pageWithInstagram.name,
  pageAccessToken: encryptToken(pageTokenData.access_token),
  metadata: { fbUserId: fbUser.id, fbUserName: fbUser.name },
  updatedAt: new Date(),
};

// Guardar en PostgreSQL
await db.insert(socialConnections).values(connectionData);
```

---

## 🎯 SCOPES REQUERIDOS

### Instagram Graph API

| Scope | Propósito | Requerido para |
|-------|-----------|----------------|
| `public_profile` | Perfil básico de Facebook | ✅ Autenticación |
| `instagram_basic` | Leer perfil de Instagram | ✅ Información básica |
| `instagram_content_publish` | Publicar contenido | ✅ Agentes IA |
| `instagram_manage_insights` | Leer métricas | ✅ Agentes IA |
| `pages_show_list` | Ver páginas de Facebook | ✅ Vinculación |
| `pages_read_engagement` | Leer engagement | ✅ Métricas |

### Formato Exacto

```
✅ CORRECTO: public_profile,instagram_basic,instagram_content_publish,instagram_manage_insights,pages_show_list,pages_read_engagement

❌ INCORRECTO: public_profile, instagram_basic, instagram_content_publish (con espacios)
```

---

## 🚨 SOLUCIÓN DE ERRORES

### Error: "Invalid Scopes"

**Causa:** Los scopes tienen espacios o están mal formateados.

**Solución:**
```typescript
// ✅ CORRECTO - sin espacios
scope: "public_profile,instagram_basic,instagram_content_publish,instagram_manage_insights,pages_show_list,pages_read_engagement"

// ❌ INCORRECTO - con espacios
scope: "public_profile, instagram_basic, instagram_content_publish"
```

---

### Error: "App not active"

**Causa:** La app está en **Modo Desarrollo** y el usuario no es administrador ni tester.

**Solución 1: Usar cuenta de administrador**
1. Inicia sesión en Facebook con la cuenta que creó la app
2. Esta cuenta tiene acceso automático incluso en modo desarrollo

**Solución 2: Agregar testers**
1. Ve a [Meta App Dashboard](https://developers.facebook.com/apps/26255015757458540/)
2. Configuración → Roles → Instagram Testers o Facebook Testers
3. Agrega el email/usuario de la cuenta de prueba
4. El tester debe aceptar la invitación desde su cuenta de Facebook

**Solución 3: Cambiar a Modo Live (Producción)**
1. Ve a [Meta App Dashboard](https://developers.facebook.com/apps/26255015757458540/)
2. En la esquina superior derecha, cambia de **Development** a **Live**
3. ⚠️ **Advertencia:** Solo haz esto si ya completaste el App Review para los scopes

---

### Error: "redirect_uri_mismatch"

**Causa:** El Redirect URI en el código no coincide con el configurado en Meta.

**Solución:**
1. Ve a [Meta App Dashboard](https://developers.facebook.com/apps/26255015757458540/)
2. Productos → Facebook Login → Configuración
3. En "Valid OAuth Redirect URIs", agrega:
   ```
   http://localhost:5000/api/social/instagram/callback
   http://localhost:5000/api/social/facebook/callback
   ```
4. Guarda cambios

---

### Error: "No se encontró cuenta de Instagram Business"

**Causa:** La cuenta de Instagram no es Business/Creator o no está vinculada a Facebook.

**Solución:**
1. **Convertir a Business:**
   - Instagram → Configuración → Cuenta → Cambiar a cuenta profesional
   
2. **Vincular a Facebook:**
   - Instagram → Configuración → Cuenta → Vinculación de cuentas → Facebook
   - Selecciona tu página de Facebook

3. **Verificar permisos:**
   - Debes ser administrador de la página de Facebook

---

## 📁 ESTRUCTURA DE ARCHIVOS

```
RedesPRO/
├── .env                              # Variables de entorno
├── components/
│   └── connect-social-buttons.tsx    # Botones de conexión (Frontend)
├── server/
│   ├── meta/
│   │   └── oauthHandler.ts           # Handler OAuth (Backend)
│   └── routes/
│       └── social.ts                 # Rutas de conexión
└── shared/
    └── models/
        └── auth.ts                   # Modelo social_connections
```

---

## 🧪 TESTING

### 1. Verificar Redirect URI en Meta

```bash
# En Meta App Dashboard, verifica:
# Facebook Login → Settings → Valid OAuth Redirect URIs
# Debe incluir:
http://localhost:5000/api/social/instagram/callback
```

### 2. Probar Flujo Completo

```bash
# 1. Iniciar servidor
npm run dev

# 2. Abrir navegador
http://localhost:5000/conectar-redes

# 3. Click en "Conectar Instagram"
# → Redirige a Facebook OAuth
# → Acepta permisos
# → Redirige a /conectar-redes?success=instagram

# 4. Verificar en base de datos
psql -d redespro -c "SELECT * FROM social_connections WHERE platform='instagram';"
```

### 3. Verificar Tokens Encriptados

```typescript
// En servidor
import { decryptToken } from "./server/utils/encryption";
import { db } from "./server/db";
import { socialConnections } from "./shared/models/auth";
import { eq } from "drizzle-orm";

const conn = await db.select()
  .from(socialConnections)
  .where(eq(socialConnections.platform, "instagram"))
  .limit(1);

console.log("Encrypted:", conn[0].accessToken);
console.log("Decrypted:", decryptToken(conn[0].accessToken));
```

### 4. Probar Health Endpoint

```bash
curl http://localhost:5000/api/social/health \
  -H "Cookie: session=YOUR_SESSION_COOKIE"
```

**Response esperada:**
```json
{
  "userId": "user-id",
  "connections": [
    {
      "platform": "instagram",
      "connected": true,
      "username": "mi_negocio_ig",
      "pageName": "Mi Página",
      "expiresAt": "2026-05-31T00:00:00.000Z",
      "isExpired": false,
      "needsRefresh": false,
      "daysUntilExpiry": 60
    }
  ],
  "summary": {
    "total": 1,
    "expired": 0,
    "needsRefresh": 0,
    "healthy": 1
  }
}
```

---

## 🔐 SEGURIDAD

### Tokens Encriptados con AES-256-GCM

```typescript
// server/utils/encryption.ts
export function encryptToken(token: string): string {
  const iv = crypto.randomBytes(16);
  const key = Buffer.from(process.env.TOKEN_ENCRYPTION_KEY!, "hex");
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  
  let encrypted = cipher.update(token, "utf8", "hex");
  encrypted += cipher.final("hex");
  const authTag = cipher.getAuthTag().toString("hex");
  
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted}`;
}
```

### Nunca Loguear Tokens

```typescript
// ✅ CORRECTO
console.log("[OAuth] Got token, length:", accessToken.length);

// ❌ INCORRECTO
console.log("[OAuth] Got token:", accessToken); // ¡Nunca hacer esto!
```

---

## 📊 ENDPOINTS API

### OAuth Flow

| Método | Endpoint | Propósito |
|--------|----------|-----------|
| GET | `/api/auth/instagram/connect` | Iniciar OAuth |
| GET | `/api/social/instagram/callback` | Callback de Meta |
| GET | `/api/auth/facebook/connect` | Iniciar OAuth FB |
| GET | `/api/social/facebook/callback` | Callback Meta FB |

### Gestión de Conexiones

| Método | Endpoint | Propósito |
|--------|----------|-----------|
| GET | `/api/social/connections` | Obtener conexiones |
| GET | `/api/social/health` | Health check |
| DELETE | `/api/social/instagram/disconnect` | Desconectar IG |
| DELETE | `/api/social/facebook/disconnect` | Desconectar FB |
| POST | `/api/social/instagram/refresh` | Refresh token IG |
| POST | `/api/social/facebook/refresh` | Refresh token FB |

---

## 🔗 REFERENCIAS

- [Instagram Graph API Documentation](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api)
- [Facebook Login for Business](https://developers.facebook.com/docs/facebook-login/)
- [Instagram Content Publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing-api)
- [Instagram Insights](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/insights)
- [Access Token Management](https://developers.facebook.com/docs/facebook-login/guides/access-tokens)
- [Meta App Dashboard](https://developers.facebook.com/apps/26255015757458540/)

---

**Implementación completada:** 1 de abril de 2026  
**Estado:** ✅ Producción lista  
**Meta App ID:** 26255015757458540  
**Graph API Version:** v21.0
