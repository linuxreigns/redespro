# 📘 Manual de Configuración de Redes Sociales

## Redes Pro — Guía Completa de Conexión Meta (Instagram + Facebook)

> **Última actualización:** 8 de abril de 2026
> **Meta Graph API:** v21.0
> **App ID:** 26255015757458540

---

## 📋 Requisitos Previos

### 1. Cuenta de Facebook
- Una **Página de Facebook** (no perfil personal)
- Debes ser **Administrador** de la página

### 2. Cuenta de Instagram
- Cuenta **Business** o **Creator** (no personal)
- Vinculada a tu Página de Facebook

### 3. Meta App (Developers)
- App creada en https://developers.facebook.com/
- Producto **Facebook Login** agregado
- Permisos configurados (ver sección 2)

---

## 🔧 Configuración Inicial de Meta App

### Paso 1: Crear la App
1. Ve a https://developers.facebook.com/ → **My Apps** → **Create App**
2. Selecciona **Business** como tipo
3. Ponle nombre: "RedesPro DEV"
4. Completa la verificación

### Paso 2: Agregar Producto "Facebook Login"
1. En el dashboard de tu App → **Add Product** → **Facebook Login**
2. Selecciona **Web** como plataforma
3. Configura:
   - **Site URL:** `http://localhost:5000`
   - **Redirect URIs:** `http://localhost:5000/api/social-connect/callback`

### Paso 3: Configurar Permisos
1. Ve a **App Review** → **Permissions and Features**
2. Busca y agrega estos permisos (aparecerán como "Ready for testing"):

| Permiso | Propósito | Estado |
|---------|-----------|--------|
| `public_profile` | Identidad del usuario | Auto-aprobado |
| `pages_show_list` | Ver páginas que administra | Ready for testing |
| `pages_read_engagement` | Leer métricas de la página | Ready for testing |
| `instagram_basic` | Leer perfil e IG media | Ready for testing |
| `instagram_content_publish` | Publicar en IG | Ready for testing |
| `instagram_manage_insights` | Leer métricas de IG | Ready for testing |
| `pages_manage_posts` | Publicar contenido en Facebook Page | Ready for testing |
| `business_management` | Resolver páginas vía Business Portfolio fallback | Según App Review |

### Paso 4: Obtener App ID y App Secret
1. Ve a **Settings** → **Basic**
2. Copia:
   - **App ID:** `26255015757458540`
   - **App Secret:** Click **Show** → copiar (se necesita contraseña de Facebook)

### Paso 5: Configurar Roles
1. **Roles** → **Roles** → Asegúrate de ser **Admin**
2. **Roles** → **Page Access** → Agrega tu Página de Facebook
3. **Roles** → **Instagram Testers** → Agrega tu username de Instagram

---

## 🔑 Configuración del Proyecto (.env)

### ⚠️ Problema común detectado
La variable `META_APP_SECRET` puede estar definida en **dos lugares**:
1. Archivo `.env` del proyecto
2. Variable de entorno del sistema operativo

**El OS tiene prioridad sobre .env**, causando errores difíciles de detectar.

### Solución
```bash
# 1. Verificar si existe variable en OS
echo $META_APP_SECRET

# 2. Si existe, eliminarla para que .env sea la fuente de verdad
unset META_APP_SECRET

# 3. Verificar que .env tiene el valor correcto
grep META_APP_SECRET .env
```

### Variables requeridas en `.env`
```env
META_APP_ID=26255015757458540
META_APP_SECRET=<tu_app_secret_de_32_caracteres>
PUBLIC_DOMAIN=http://localhost:5000
WP_MEDIA_BASE_URL=https://redespro.app
WP_MEDIA_USERNAME=media@redespro.app
WP_MEDIA_PASSWORD=<application_password_wordpress>
```

### Para producción
```env
PUBLIC_DOMAIN=https://redespro.app
```

---

## 📱 Vincular Instagram con Facebook Page

### Paso 1: Crear Facebook Page (si no tienes)
1. https://www.facebook.com/pages/create
2. Elige categoría (educación, negocio, etc.)
3. Completa la info básica

### Paso 2: Convertir Instagram a Business
1. Abre Instagram → **Settings** → **Account type**
2. **Switch to Professional Account** → **Business**
3. Cuando pida, **vincula tu Facebook Page**

### Paso 3: Verificar la vinculación
1. Ve a tu Facebook Page
2. **Settings** → **Linked Accounts** → **Instagram**
3. Debe mostrar tu cuenta de Instagram conectada

---

## 🔄 Flujo de Conexión en Redes Pro

### Conexión Facebook
1. Ve a `/conectar-redes`
2. Click en **Conectar Facebook**
3. Se abre OAuth de Facebook → autoriza permisos
4. El sistema detecta automáticamente la página disponible
5. Guarda la conexión con token de 60 días

### Conexión Instagram
1. Ve a `/conectar-redes` (después de conectar Facebook)
2. Click en **Conectar Instagram**
3. Se abre OAuth de Facebook (sí, usa el mismo flujo)
4. El sistema busca la cuenta de Instagram vinculada a la página
5. Guarda la conexión con ID de cuenta de IG

### Token Expiration
- Los tokens duran **60 días** (long-lived tokens)
- El sistema los refresca automáticamente con `handleTokenRefresh`
- Si un token expira, ve a `/conectar-redes` → **Reconectar**

---

## 🚨 Solución de Problemas

### Error: "Error validating client secret"

**Causa:** `META_APP_SECRET` en `.env` no coincide con el de Meta App.

**Solución:**
1. Ve a https://developers.facebook.com/ → tu App → **Settings** → **Basic**
2. Click **Show** junto a App Secret
3. Copia el valor
4. **Si ya lo actualizaste en .env:** ejecuta `unset META_APP_SECRET` en la terminal
5. Reinicia el servidor: `Ctrl+C` → `npm run dev`

### Error: "Invalid Scopes: instagram_basic"

**Causa:** Los permisos de Instagram no están agregados a tu Meta App.

**Solución:**
1. Meta App → **App Review** → **Permissions and Features**
2. Busca `instagram_basic`, `instagram_content_publish`, `instagram_manage_insights`
3. Click **Add** en cada uno
4. Si no aparecen, tu Instagram no está vinculado a una Facebook Page

### Error: "This content isn't available right now"

**Causa:** Permisos no configurados o usuario no tiene rol en la app.

**Solución:**
1. Meta App → **Roles** → **Instagram Testers** → agrega tu username de IG
2. En Instagram app: **Settings** → **Apps and Websites** → **Testing** → acepta la invitación
3. Verifica que eres Admin en **Roles** → **Roles**

### Error: "#10 This endpoint requires pages_read_engagement"

**Causa:** La página no tiene acceso concedido en la Meta App.

**Solución:**
1. Meta App → **Roles** → **Page Access**
2. Agrega tu página de Facebook
3. Asegúrate de tener **Full Control** (Admin)
4. Re-desconecta y reconecta desde `/conectar-redes`

### Error: "No se encontraron páginas de Facebook"

**Causa:** El usuario no es admin de ninguna página, o la página no existe.

**Solución:**
1. Verifica que tienes una **Página** (no perfil personal)
2. Un perfil personal tiene URL con `profile.php?id=...`
3. Una página tiene URL con `facebook.com/nombre-pagina`
4. Si solo tienes perfil personal, crea una página desde https://www.facebook.com/pages/create

### Error: `business_management` pendiente / páginas en Business Portfolio

**Causa:** La app no puede leer `/me/businesses` por permisos de App Review.

**Solución recomendada:**
1. Reautorizar conexión y aceptar todos los permisos.
2. Asegurar acceso real del perfil a la página.
3. Mantener habilitado scope `business_management` en OAuth para ambientes con Business Portfolio.
4. Si en producción no está aprobado, operar con páginas accesibles por `/me/accounts`.

### Error: se publica en Facebook pero no en Instagram (o sin imagen)

**Causa común:** la imagen no tiene URL pública accesible por Meta.

**Solución en Redes Pro (ya implementada):**
1. Subir imagen normalmente desde UI.
2. Backend genera URL pública automáticamente:
   - Object Storage
   - WordPress Media API (fallback)
3. No pedir URL manual al usuario final.

### Error: "No se encontró Instagram Business vinculado a tus páginas"

**Causa:** La Instagram no está en modo Business o no está vinculada a la página.

**Solución:**
1. Instagram app → **Settings** → **Account type** → **Switch to Business**
2. Facebook Page → **Settings** → **Linked Accounts** → **Instagram** → vincula la cuenta
3. Re-conecta desde `/conectar-redes`

### Error: Token exchange falla sin datos de respuesta

**Causa:** Redirect URI no configurado en Meta App.

**Solución:**
1. Meta App → **Facebook Login** → **Settings**
2. En **Valid OAuth Redirect URIs**, agrega:
   - `http://localhost:5000/api/social-connect/callback`
   - `https://redespro.app/api/social-connect/callback` (producción)

---

## 🔐 Tokens y Seguridad

### Ciclo de vida de tokens

```
OAuth Code (short-lived) → Access Token (short-lived, ~1h) → Long-Lived Token (60 días)
```

### Almacenamiento
- Los tokens se **encriptan con AES-256-GCM** antes de guardar en BD
- La clave de encriptación está en `TOKEN_ENCRYPTION_KEY` en `.env`
- Nunca se loguean tokens completos

### Refresh automático
- El servicio `tokenRefreshService` verifica tokens próximos a expirar
- Se ejecuta cada vez que el servidor inicia
- Refresca tokens que expiren en los próximos 7 días

---

## 📊 Endpoints de Conexión

| Método | Endpoint | Propósito |
|--------|----------|-----------|
| GET | `/api/social-connect/start?platform=facebook` | Iniciar OAuth |
| GET | `/api/social-connect/start?platform=instagram` | Iniciar OAuth |
| GET | `/api/social-connect/callback?code=...&state=...` | Callback OAuth |
| GET | `/api/social-connect/status` | Ver estado de conexiones |
| DELETE | `/api/social-connect/facebook` | Desconectar Facebook |
| DELETE | `/api/social-connect/instagram` | Desconectar Instagram |

---

## 🏗️ Arquitectura del Flujo

```
┌─────────────────────────────────────────────────────────────┐
│  Usuario en /conectar-redes → Click "Conectar Facebook"     │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  GET /api/social-connect/start?platform=facebook            │
│  - Genera UUID state (CSRF)                                 │
│  - Guarda state en sesión                                   │
│  - Devuelve authURL de Facebook OAuth                       │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  Usuario autoriza en Facebook → Redirige a callback         │
│  URL: /api/social-connect/callback?code=XXX&state=YYY       │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  GET /api/social-connect/callback                           │
│  1. Verifica state === session.socialConnectState (CSRF)    │
│  2. Verifica state no expired (10 min)                      │
│  3. POST a graph.facebook.com/v21.0/oauth/access_token      │
│     → Obtiene short-lived token                             │
│  4. POST a graph.facebook.com/v21.0/oauth/access_token      │
│     grant_type=fb_exchange_token                            │
│     → Obtiene long-lived token (60 días)                    │
│  5. GET graph.facebook.com/v21.0/me?fields=id,name          │
│     → Obtiene info del usuario                              │
│  6. GET graph.facebook.com/v21.0/me/accounts                 │
│     → Obtiene páginas del usuario                           │
│  7. Guarda en BD (social_connections) con token encriptado  │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  Redirige a /conectar-redes?success=facebook                │
│  UI muestra "Facebook conectado ✅"                          │
└─────────────────────────────────────────────────────────────┘
```

---

## 📁 Archivos Involucrados

| Archivo | Propósito |
|---------|-----------|
| `server/routes/social-connect.ts` | Rutas principales de OAuth |
| `server/meta/oauthHandler.ts` | Legacy OAuth (todavía usado por rutas /api/auth/*) |
| `server/meta/insightsService.ts` | Fetch de métricas desde Meta API |
| `server/meta/tokenRefreshService.ts` | Refresh automático de tokens |
| `server/utils/encryption.ts` | Encriptación AES-256-GCM |
| `shared/models/auth.ts` | Modelo `social_connections` |
| `app/conectar-redes/page.tsx` | UI de conexión |
| `hooks/use-network-setup.ts` | Hook de estado de conexiones |

---

## ✅ Checklist de Configuración Nueva

Para un nuevo desarrollador o entorno:

- [ ] Meta App creada con producto Facebook Login
- [ ] Permisos agregados: `pages_show_list`, `pages_read_engagement`, `instagram_basic`, `instagram_content_publish`, `instagram_manage_insights`
- [ ] Redirect URI configurado: `http://localhost:5000/api/social-connect/callback`
- [ ] Página de Facebook creada y vinculada a Instagram Business
- [ ] Usuario es Admin de la Meta App y tiene Page Access
- [ ] Instagram Tester agregado (si aplica)
- [ ] `.env` con `META_APP_ID` y `META_APP_SECRET` correctos
- [ ] Ejecutar `unset META_APP_SECRET` en terminal antes de `npm run dev`
- [ ] Servidor corriendo: `npm run dev`
- [ ] Conexión Facebook exitosa desde `/conectar-redes`
- [ ] Conexión Instagram exitosa desde `/conectar-redes`
- [ ] Dashboard muestra métricas sin errores de permisos

---

## 🔍 Diagnóstico Rápido

```bash
# 1. Verificar que el servidor lee el secret correcto
cd /home/bob/proyectos/RedesPro/RedesPRO
node -e "require('dotenv').config(); console.log(process.env.META_APP_SECRET?.substring(0,8)+'...')"

# 2. Verificar que no hay variable de OS pisando el .env
echo $META_APP_SECRET  # Debe estar vacío

# 3. Verificar conexiones en BD
psql $DATABASE_URL -c "SELECT id, platform, platform_username, page_name, access_token_expires_at FROM social_connections;"

# 4. Verificar permisos de la Meta App
curl -s "https://graph.facebook.com/v21.0/26255015757458540/permissions?access_token=$(node -e "require('dotenv').config(); console.log(process.env.META_APP_SECRET)")" | jq
```

---

## 📞 Escalamiento

Si nada funciona:

1. **Logs del servidor:** buscar `[Social Connect]` en la terminal
2. **Meta App Dashboard:** revisar errores en https://developers.facebook.com/ → tu App → **Insights**
3. **Graph API Explorer:** probar tokens manualmente en https://developers.facebook.com/tools/explorer/
4. **Verificar permisos del token:** `GET https://graph.facebook.com/v21.0/me/permissions?access_token=TU_TOKEN`

---

## 🐛 Bugs Detectados y Resueltos (2 Abril 2026)

### Bug 1: `relation "woo_subscriptions" does not exist`
**Síntoma:** La app falla al cargar `/conectar-redes` y el dashboard.
**Causa:** El modelo `wooSubscriptions` apuntaba a la tabla `woo_subscriptions` que no existe. La tabla real se llama `subscriptions`.
**Fix:** `shared/models/auth.ts` — cambiar `pgTable("woo_subscriptions"` → `pgTable("subscriptions"`.

### Bug 2: `Error validating client secret` (Facebook OAuth)
**Síntoma:** Token exchange falla con HTTP 400 de Facebook.
**Causa:** `META_APP_SECRET` en el sistema operativo (variable de entorno) tenía un valor viejo que sobrescribía el `.env`.
**Fix:**
```bash
echo $META_APP_SECRET    # Verificar si existe
unset META_APP_SECRET    # Eliminar para que .env sea la fuente
npm run dev              # Reiniciar
```

### Bug 3: WooCommerce spam (4+ errores por página)
**Síntoma:** Cada página generaba 4+ líneas idénticas de error `rest_no_route`.
**Causa:** 4 componentes llaman al endpoint de suscripción al montar. WooCommerce Subscriptions no está activo.
**Fix:** `server/services/woocommerceService.ts` — deduplicación de errores (máx 1 log por tipo cada 30s).

### Bug 4: `tokenResponse is not defined`
**Síntoma:** OAuth conecta pero falla después del token exchange.
**Causa:** Variable declarada dentro de `try/catch` pero accedida fuera del bloque.
**Fix:** Eliminar try/catch innecesario; el catch global ya maneja errores.

### Bug 5: `_global-error.tsx` vs `global-error.tsx`
**Síntoma:** Producción build falla.
**Causa:** Dos archivos de error global. El viejo usa `useContext` fuera de provider.
**Fix:** `rm app/_global-error.tsx`.

### Bug 6: Duplicate `PLAN_MAP`
**Síntoma:** Suscripciones no se mapean correctamente.
**Causa:** `woocommerceService.ts` tenía IDs hardcoded (3387-3391) que no coinciden con `shared/models/auth.ts` (101-106).
**Fix:** Importar `PLAN_MAP` desde `shared/models/auth.ts` como fuente única.

### Bug 7: TypeScript `any` en `insightsService.ts`
**Síntoma:** 2 errores de compilación `implicit any`.
**Causa:** Parámetros sin tipo en `fetchPostInsights`.
**Fix:** Interfaces `InstagramMediaRaw` y `FacebookPostRaw` creadas.

---

## 🔑 Regla de Oro

> **NUNCA** definas `META_APP_SECRET`, `DATABASE_URL`, `OPENAI_API_KEY`, etc. como variables de entorno del sistema operativo.
> **SIEMPRE** usa `.env`.
> Si accidentalmente las exportaste, ejecuta `unset NOMBRE_VAR` antes de `npm run dev`.
